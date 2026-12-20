# Módulo de Pagos Mensuales — Entrega 1: Diseño

Estado: **aprobado (2026-12-14)**. Entrega 2 (dominio, aplicación, infraestructura, MSW) implementada.

> **Reemplazado (2026-12-19):** el backend real (`/api/v1/monthly-payments`: planes manual/purchase/deferral, calendario, pagar/desmarcar) sustituyó el contrato supuesto de este documento. El código vigente está en `src/modules/monthly-payments/`; lo de abajo queda como historia.

Decisiones confirmadas: vista previa automática (debounce 400 ms, cancela la anterior); mes sin pagos → EmptyState / barra en $0.00;
selector de mes sin límite al pasado; «Pagos mensuales» en la navegación tras «Tarjetas y deudas»; aviso de deuda total bajada en todo pago;
se permiten dependencias shadcn/Radix; Storybook se instala en la entrega 6; Deudas no se refactoriza: sólo se amplían sus mocks (H1).

## 0. Hallazgos en el repositorio (afectan el plan)

| # | Hallazgo | Impacto | Propuesta |
|---|---|---|---|
| H1 | *(Resuelto: el backend ya expone `monthly_payment`; ver supuestos.)* El prerrequisito no se cumplía: `Debt` (`modules/debts/application/contracts.ts`) expone `credit_limit`, `current_balance`, `available_credit`; **no** tiene `credit_total`, `total_debt` ni `monthly_payment`. El mock `GET /debts` devuelve esa forma. | `AccountOptionsReader` no tiene de dónde leer `total_debt` ni `monthly_payment`. | Este módulo consume `GET /debts` con la forma de la sección 9 del contrato (tipos propios). Actualizo **solo los fixtures MSW** de `/debts` para que incluyan los campos nuevos además de los actuales (aditivo; no rompe Deudas). El refactor real de Deudas queda fuera. |
| H2 | Contrato de tasas incoherente: "tasas en porcentaje" (`rate: "36.00"`), pero `assumptions.monthly_rate: "0.030000"` es una fracción (3 %). | Mostrar `monthly_rate` como 0.03 % sería un error grave. | Supuesto: `monthly_rate` es **fracción** (se mapea con `Rate.fromApiString`); el resto (`rate`, `vat_rate`) en porcentaje (`Rate.fromPercentString`). Confirmar con backend. |
| H3 | `shared/domain/rate.ts` asume fracción desde la API. | Ninguno si los mappers usan `fromPercentString`/`toPercentString`. | Sin cambios en `Rate`. |
| H4 | Deudas ya tiene un "plan a meses" propio (`POST /debts/{id}/installment-plans`, forma distinta). | Dos fuentes de verdad para lo mismo. | No lo toco. Recomiendo retirarlo cuando exista el backend nuevo (tarea aparte). |
| H5 | No hay shadcn/ui ni Radix instalados; `EmptyState` y `EstimateDisclaimer` viven en `modules/debts/presentation/financial-components.tsx`. Los estilos son clases CSS globales (`button`, `shell`…), no componentes `shared/ui`. | Los componentes compartidos de la sección 6 no existen. | Crear `src/shared/presentation/` con los componentes listados; mover `EmptyState`/`EstimateDisclaimer` ahí y reexportar desde Deudas (sin cambiar su comportamiento). Para diálogo, combobox, switch, sheet: añadir `@radix-ui/*` vía shadcn (ver P6). |
| H6 | No hay Storybook ni `eslint-plugin-boundaries`. | Entregables 6 y "límites de módulos". | Límites con `no-restricted-imports` de ESLint (sin dependencia nueva). Storybook: ver P7. |
| H7 | `formatMoney` devuelve `"MXN 1,234.56"`. | Ya cumple "un único formatMoney()". | Reutilizar tal cual. |

## 1. Estructura del módulo

```text
src/modules/monthly-payments/
├── domain/
│   ├── entities/            installment-plan.ts  monthly-item.ts  month-view.ts  account-option.ts  payment.ts  account-adjustment.ts
│   ├── value-objects/       year-month.ts (YYYY-MM, prev/next/today)  calendar-date.ts (YYYY-MM-DD sin zona horaria)
│   ├── services/            plan-type-config.ts (campos por tipo de plan, declarativo)  account-effect.ts (tabla acción → efecto, solo flechas, sin cálculo)
│   └── errors.ts            códigos: credit_limit_exceeded | monthly_payment_exceeds_debt | assigned_exceeds_debt | account_not_found
├── application/
│   ├── dto/api-contract.ts  # ÚNICO archivo con tipos del contrato §9 (se reemplaza por openapi-typescript)
│   ├── ports/               plan-reader.ts  plan-writer.ts  month-reader.ts  payment-writer.ts  manual-charge-writer.ts  account-options-reader.ts
│   └── use-cases/           preview-plan  create-plan  update-plan  cancel-plan  settle-plan  list-plans  get-plan  get-plan-installments
│                            get-month  get-projection  get-upcoming  create-manual-charge  update-manual-charge  void-manual-charge
│                            register-payment  void-payment  list-account-options
├── infrastructure/
│   ├── http-monthly-payments.repository.ts   # implementa PlanReader/PlanWriter/MonthReader/PaymentWriter/ManualChargeWriter con apiRequest
│   ├── http-account-options.reader.ts        # GET /cards + GET /debts → AccountOption (solo los 7 campos)
│   ├── mappers.ts                            # string ↔ Money/Rate, errores fields[] anidados
│   └── query-keys.ts
├── presentation/
│   ├── components/  month-view/ projection/ plans/ forms/ badges/ account/
│   ├── hooks/       use-month-query.ts  use-projection-query.ts  use-plans-query.ts  use-plan-preview.ts  use-money-mutation.ts (invalidaciones)
│   ├── forms/       plan-form.schema.ts  manual-charge.schema.ts  payment.schema.ts  map-api-field-errors.ts
│   └── pages/       monthly-view-page.tsx  projection-page.tsx  plans-page.tsx  plan-detail-page.tsx
├── module.ts        # composition root (instancia repos, expone casos de uso)
└── index.ts         # API pública: páginas + monthlyPaymentsQueryKeys
```

Nota de diseño: entidades = tipos de dominio con `Money`/`Rate` (no clases con lógica). El dominio no calcula nada financiero; sus únicos "servicios" son configuración declarativa y aritmética de calendario (`YearMonth.next()`), que no es regla financiera.

Ports pequeños: `ManualChargeWriter` se añade a los cinco pedidos porque cargos manuales no encajan en `PlanWriter` ni `PaymentWriter` (ISP).

## 2. Rutas (páginas delgadas)

| Ruta | Archivo | Estado en URL (nuqs) |
|---|---|---|
| `/monthly-payments` | `src/app/(app)/monthly-payments/page.tsx` | `month=YYYY-MM` (default mes actual), `debt_id` |
| `/monthly-payments/projection` | `.../projection/page.tsx` | `months=3\|6\|12` (default 6) |
| `/monthly-payments/plans` | `.../plans/page.tsx` | `status`, `debt_id`, `plan_type`, `cursor` |
| `/monthly-payments/plans/[id]` | `.../plans/[id]/page.tsx` | — |

Formularios (compra a meses, cargo manual, registrar pago) como diálogos/sheets controlados por URL: `?new=plan`, `?new=charge`, `?pay=<item_id>` → se pueden enlazar y el botón "atrás" los cierra. Prefetch del mes actual en el Server Component de `/monthly-payments` con `HydrationBoundary` vía `serverApi`.

## 3. Árbol de componentes

```text
MonthlyViewPage
├── PageHeader (acciones: Agregar compra a meses · Cargo manual del mes)
├── MonthPicker (anterior / hoy / siguiente / directo)   AccountFilter (debt_id)
├── MonthTotals → StatCard ×5 (total, pagado, pendiente, vencido, intereses)
├── [loading] MonthSkeleton · [vacío] EmptyState · [error] ErrorState (reintento, request_id)
└── AccountGroup ×N
    ├── encabezado: account_name, subtotal/pagado/pendiente
    ├── AccountAllocationBar (deuda total, asignado en meses, por asignar; icono + texto)
    └── DataTable<MonthlyItem>  (móvil: MonthlyItemCard lista compacta)
        └── fila: concepto · "Mensualidad 3 de 12" · fecha · desglose (si interés/IVA>0) · total · pagado · PlanTypeBadge · ItemStatusBadge · RowActions(pagar, anular pago, ver plan)

ProjectionPage → MonthsSelector · ProjectionChart (dynamic, Recharts) · ProjectionTable (equivalente accesible; fila → /monthly-payments?month=)

PlansPage → PlanFilters · DataTable<PlanSummary> · paginación por cursor
PlanDetailPage → PlanSummaryCard · AssumptionsPanel · AmortizationTable (candado en pagadas) · PlanActions (Editar · Cancelar · Liquidar → ConfirmDialog → AccountImpactPanel real)

PlanFormSheet
├── AccountCombobox (AccountOptionsReader) → AccountSummaryCard
├── concepto · fecha compra · MoneyInput monto · MoneyInput enganche
├── PlanTypeSegmented → campos según PLAN_TYPE_CONFIG
│   ├── no_interest: nada (interés $0.00 fijo)
│   ├── with_interest: RateInput (valor, anual/mensual, nominal/efectiva) · método · IVA (switch + %)
│   └── deferred: meses de diferimiento · [si tasa] RateInput + política
├── mensualidades · primer pago · notas
├── PlanPreviewPanel ("Estimado", EstimateDisclaimer, AmortizationTable, AssumptionsPanel)
├── AccountImpactPanel (Deuda total antes→después · Pago mensual antes→después · Crédito disponible) + BlockingReasons
└── Guardar (habilitado sólo con preview vigente ∧ can_apply)

ManualChargeSheet → AccountCombobox · "Por asignar" (unassigned de la API) · concepto · monto · fecha · notas
RegisterPaymentDialog → monto (default pendiente) · fecha · nota → resultado: OverpaidNotice + AccountImpactPanel
```

Compartidos en `src/shared/presentation/`: MoneyText, MoneyInput, RateText, RateInput, AssumptionsPanel, EstimateDisclaimer, DataTable, StatCard, EmptyState, ErrorState, PageHeader, ConfirmDialog, MonthPicker. Propios del módulo (no se reutilizan fuera): PlanTypeBadge, ItemStatusBadge, AmortizationTable, AccountSummaryCard, AccountImpactPanel — pueden subir a `shared` si otro módulo los necesita.

## 4. Tipos del contrato

`application/dto/api-contract.ts` transcribe la sección 9 literalmente (strings decimales, enums como uniones):
`AccountOptionDto`, `PlanRequestDto`, `InterestDto`, `PlanDto` (= preview + `id`, `status`, `version`), `PlanPreviewDto = Omit<PlanDto,'id'|'status'|'version'>`, `ScheduleRowDto`, `AccountAdjustmentDto`, `BlockingReasonDto`, `MonthlyItemDto`, `MonthViewDto`, `AccountGroupDto`, `ProjectionDto`, `PaymentRequestDto`, `PaymentDto`, `ManualChargeRequestDto`, `CursorPage<T>`, `ApiErrorDto`.

Los mappers producen tipos de dominio con `Money`/`Rate`; la presentación sólo ve dominio. Al llegar el OpenAPI, `api-contract.ts` pasa a ser reexports de `schema.d.ts` y nada más cambia.

## 5. Query keys e invalidación

```ts
monthlyPaymentsKeys = {
  all: ['monthly-payments'],
  month: (month, debtId?) => [...all, 'month', month, { debtId }],
  projection: (from, to) => [...all, 'projection', from, to],
  upcoming: (days) => [...all, 'upcoming', days],
  plans: (filters) => [...all, 'plans', 'list', filters],
  plan: (id) => [...all, 'plans', 'detail', id],
  installments: (id) => [...all, 'plans', 'detail', id, 'installments'],
  accounts: () => [...all, 'accounts'],
  // preview: useQuery con enabled + signal, gcTime 0; nunca se lee como dato definitivo
}
```

Toda mutación de dinero invalida `monthlyPaymentsKeys.all` **y** `['debts']` (clave raíz pública de Deudas, sin importar sus archivos: la clave se duplica como literal documentado o se expone en `@/modules/debts` index). Sin optimistas. `staleTime` 30 s para mes y cuentas.

## 6. Supuestos (los aplico salvo que digas otra cosa)

- S1 `monthly_rate` de `assumptions` es fracción (H2).
- S2 Debounce de preview 400 ms; petición anterior abortada con `AbortSignal`; 429 en preview → aviso "Demasiadas solicitudes, reintentando…" sin bloquear el formulario, Guardar deshabilitado.
- S3 Tolerancia de fecha de compra futura: 30 días, en `env.ts` (`NEXT_PUBLIC_PURCHASE_FUTURE_TOLERANCE_DAYS`).
- S4 Aviso de tasa fuera de rango: anual > 150 % o mensual > 12 % → advertencia no bloqueante.
- S5 "Preview vigente" = la respuesta corresponde exactamente al payload actual del formulario (comparación del payload serializado).
- S6 Proyección: `from` = mes actual, `to` = mes actual + (n − 1). La aritmética de meses es calendario, no regla financiera.
- S7 Fechas `YYYY-MM-DD` se formatean parseando componentes (sin `new Date(string)`), para evitar el desplazamiento por zona horaria.
- S8 Editar plan: PATCH sólo con los campos modificables; la API decide qué mensualidades cambian.
- S9 Mocks MSW en `src/mocks/monthly-payments-handlers.ts` con estado en memoria; los mocks sí "calculan" de forma trivial (sin interés real) porque son simulación del backend, nunca código de producción.

## 6b. Supuestos de contrato añadidos en la entrega 2

Marcados `ASSUMPTION` en `application/dto/api-contract.ts`; confírmalos con backend.

- Las cuentas se leen de `GET /cards` (tarjetas) y `GET /debts` (préstamos) del backend real: `credit_limit` → `credit_total` (nulo en préstamos), `current_balance` → `total_debt`, `monthly_payment` tal cual; `available_credit` lo reporta la API (el cliente no lo deriva).
- Un plan guardado repite los campos de su petición y trae `remaining_installments`.
- `GET /installment-plans/{id}/installments` → página de filas del calendario + `item_id`, `paid_amount`, `status`.
- Cada renglón mensual trae `payments[]` (id, monto, fecha, estado) para poder anular un pago desde el renglón.
- `GET /monthly-payments/upcoming` → `{ items }`; los cargos manuales responden con el renglón resultante.
- `cancel` / `settle` reciben `{ version }` para detectar 409.

## 7. Riesgos

- Si cambian los campos de cuentas en `/cards` o `/debts`, sólo cambian `http-account-options.reader.ts` y su DTO.
- Añadir Radix/shadcn amplía dependencias y el estilo actual es CSS global: habrá que adaptar los componentes al sistema de clases existente.
- Alcance grande (6 entregas). La cobertura ≥ 90 % en domain/application es alcanzable; el E2E depende de `dev:mock`.
