# Requerimientos del Frontend — Plataforma de Finanzas Personales

**Versión:** 1.0\
**Fecha:** 13 de diciembre de 2026\
**Base:** Documento de requerimientos del backend v1.0 (8 de diciembre de 2026)\
**Stack:** Next.js · TypeScript · Tailwind CSS · shadcn/ui\
**Estilo arquitectónico:** Clean Architecture + módulos por funcionalidad (feature modules)

---

## 1. Visión y alcance

Construir la interfaz web de un libro de finanzas personales similar a un Excel dinámico. El usuario captura manualmente ingresos, gastos, compras, pagos, transferencias y ajustes; la interfaz muestra saldos, deudas, flujo de efectivo y rendimientos estimados que calcula el backend. El frontend **no calcula reglas financieras**: presenta, captura y valida formato; toda regla de negocio vive en la API.

### 1.1 Objetivos

- Captura manual rápida: registrar un movimiento en pocos segundos, con teclado.
- Vista tipo hoja de cálculo (libro) con filtros, ordenamiento, agrupación y totales.
- Distinguir siempre lo **estimado** de lo **real**, y lo **capturado manualmente** de lo **calculado**.
- Mostrar supuestos y fecha de última actualización en cada dato financiero.
- Arquitectura modular, testeable y escalable, con límites claros entre módulos.
- Responsive (escritorio primero, usable en móvil), accesible y en español (México).

### 1.2 Fuera del alcance del MVP

- Conexiones bancarias e integraciones con agregadores (se deja la frontera arquitectónica y un *feature flag* apagado).
- Importación CSV con mapeo de columnas.
- Multimoneda (MXN es la única moneda; el campo `currency` se conserva en tipos y componentes).
- Adjuntos, exportación de datos, app nativa.
- Ejecutar pagos o transferencias reales.

---

## 2. Stack tecnológico

| Área | Decisión |
| --- | --- |
| Framework | Next.js (versión estable vigente) con App Router y React Server Components donde aporten valor |
| Lenguaje | TypeScript en modo `strict`; sin `any` salvo justificación documentada |
| Estilos | Tailwind CSS con tokens de diseño como variables CSS |
| Componentes UI | shadcn/ui (Radix UI) copiados al repositorio en `shared/ui` |
| Iconos | lucide-react |
| Datos del servidor | TanStack Query (caché, invalidación, mutaciones optimistas controladas) |
| Tablas | TanStack Table + TanStack Virtual para el libro |
| Formularios | React Hook Form + Zod (`@hookform/resolvers`) |
| Estado de UI local/global | Estado local de React primero; Zustand solo para estado de UI transversal (sidebar, preferencias) |
| Estado en URL | `nuqs` o equivalente para filtros, paginación y orden (enlaces compartibles) |
| Gráficas | Recharts mediante el componente `chart` de shadcn/ui |
| Dinero y decimales | `decimal.js` (o `big.js`); los montos viajan como **string** desde la API, nunca como `number` |
| Fechas | `date-fns` + `date-fns-tz`; UTC en transporte, zona del usuario al mostrar |
| Cliente HTTP / contratos | `openapi-typescript` + `openapi-fetch` generados desde el OpenAPI de FastAPI |
| Internacionalización | `next-intl`, locale `es-MX` (preparado para más idiomas) |
| Temas | `next-themes` (claro/oscuro/sistema) |
| Notificaciones | `sonner` (toasts) |
| Pruebas | Vitest, Testing Library, MSW, Playwright, `jest-axe` / `@axe-core/playwright` |
| Calidad | ESLint (flat config), Prettier, `eslint-plugin-boundaries` o `dependency-cruiser`, Husky + lint-staged, `tsc --noEmit` |
| Documentación de UI | Storybook (recomendado para el design system) |
| Contenedores | Docker multi-stage (salida `standalone`) y servicio en `compose.yaml` |
| CI | GitHub Actions o equivalente |
| Gestor de paquetes | pnpm con lockfile y versiones fijadas |

**Decisiones técnicas fijas:**

- El navegador nunca habla directo con la API de FastAPI: lo hace a través de *route handlers* de Next.js (patrón BFF), para que los tokens vivan en cookies `HttpOnly` y no en JavaScript.
- Ningún valor monetario ni tasa se convierte a `number` de JavaScript para operar con él.
- Los tipos del API se generan desde OpenAPI; no se escriben a mano.

---

## 3. Principios de arquitectura

### 3.1 Clean Architecture por módulos

Cada módulo de negocio (transacciones, cuentas, tarjetas, etc.) es una unidad autónoma con cuatro capas internas. Los módulos reflejan los módulos del backend para mantener un lenguaje común (*ubiquitous language*).

| Capa | Responsabilidad | Puede importar | No puede importar |
| --- | --- | --- | --- |
| **Domain** | Entidades, objetos de valor (`Money`, `Rate`, `DateRange`), enums de dominio, reglas puras de presentación (p. ej. clasificar un movimiento como ingreso/gasto/neutro para la UI), errores de dominio | Solo TypeScript y utilidades puras de `shared/domain` | React, Next.js, fetch, Zod de formularios, cualquier librería de UI |
| **Application** | Casos de uso (`registerTransaction`, `getLedger`), puertos (interfaces de repositorio), DTOs de entrada/salida, orquestación | Domain | React, Next.js, implementaciones concretas |
| **Infrastructure** | Implementación de puertos: repositorios HTTP, mappers API↔dominio, adaptadores de almacenamiento | Application, Domain | Presentation |
| **Presentation** | Componentes React, hooks de TanStack Query, esquemas de formulario, páginas de módulo, estados de carga/error/vacío | Application, Domain, `shared/ui` | Infrastructure directamente (se inyecta vía composición) |

### 3.2 Regla de dependencias

```text
Presentation -> Application -> Domain
Infrastructure -> Application / Domain
app/ (Next.js routing) -> Presentation (solo composición)
```

- El dominio no conoce React, Next.js ni HTTP.
- Los casos de uso dependen de **puertos**; la infraestructura los implementa; un *composition root* por módulo (`module.ts`) los conecta.
- Un módulo **no** importa archivos internos de otro: solo su API pública (`index.ts`). Si `dashboard` necesita datos de `transactions`, usa un caso de uso o un tipo exportado por ese módulo.
- Las reglas se hacen cumplir con lint (`eslint-plugin-boundaries` o `dependency-cruiser`) y fallan el CI.

### 3.3 SOLID aplicado al frontend

- **S — Responsabilidad única:** un componente renderiza, un hook orquesta, un caso de uso decide, un repositorio habla con la API. Componentes de más de \~150 líneas se dividen.
- **O — Abierto/cerrado:** variantes de componentes con `cva` y composición (no `if` por tipo de producto); nuevos tipos de producto se agregan registrando una configuración, no editando componentes existentes.
- **L — Sustitución de Liskov:** cualquier implementación de un puerto (HTTP real, mock, en memoria) es intercambiable sin cambiar casos de uso.
- **I — Segregación de interfaces:** puertos pequeños por caso de uso o agregado (`TransactionReader`, `TransactionWriter`), no un repositorio gigante.
- **D — Inversión de dependencias:** presentación y aplicación dependen de abstracciones; la inyección ocurre en el composition root.

### 3.4 Reglas de código limpio

- Nombres expresivos en inglés para código y en español para textos de usuario (vía i18n).
- Funciones pequeñas, puras y sin efectos laterales cuando sea posible.
- Sin lógica de negocio en componentes, `app/` ni en esquemas Zod.
- Sin `useEffect` para derivar datos que pueden calcularse en render o con selectores.
- Errores tipados y manejados; prohibido silenciar errores (`catch {}` vacío).
- Sin abstracciones prematuras: no crear puertos/capas vacías; la estructura crece con responsabilidades reales.
- Comentarios para explicar el *porqué* (reglas financieras de presentación, decisiones no obvias), no el *qué*.
- Componentes de Server vs Client explícitos; `"use client"` solo donde hay interactividad.

---

## 4. Estructura del proyecto

```text
finance-web/
├── src/
│   ├── app/                         # Solo ruteo y composición (Next.js App Router)
│   │   ├── (auth)/                  # login, register, forgot/reset password, verify-email
│   │   ├── (app)/                   # Layout autenticado con shell
│   │   │   ├── dashboard/
│   │   │   ├── ledger/
│   │   │   ├── accounts/
│   │   │   ├── credit-cards/
│   │   │   ├── debts/
│   │   │   ├── yields/
│   │   │   ├── budgets/
│   │   │   ├── goals/
│   │   │   ├── reminders/
│   │   │   └── settings/
│   │   ├── api/                     # Route handlers BFF (proxy a FastAPI, manejo de cookies)
│   │   ├── layout.tsx
│   │   ├── error.tsx / not-found.tsx
│   │   └── globals.css
│   ├── modules/
│   │   ├── identity/
│   │   ├── catalog/                 # instituciones y tipos de producto
│   │   ├── accounts/                # productos financieros + cuentas
│   │   ├── credit-cards/
│   │   ├── debts/
│   │   ├── transactions/            # captura + libro (ledger)
│   │   ├── yields/
│   │   ├── budgets/
│   │   ├── goals/
│   │   ├── reminders/
│   │   ├── dashboard/               # analítica y resumen
│   │   └── integrations/            # placeholder tras feature flag (fuera del MVP)
│   ├── shared/
│   │   ├── domain/                  # Money, Rate, DateRange, Pagination, Result, errores base
│   │   ├── application/             # tipos de caso de uso, puertos comunes
│   │   ├── infrastructure/
│   │   │   ├── http/                # cliente openapi-fetch, interceptores, mapeo de errores
│   │   │   ├── api-types/           # tipos generados desde OpenAPI (no editar a mano)
│   │   │   └── config/              # variables de entorno validadas con Zod
│   │   ├── presentation/            # shell, layouts, hooks genéricos, formateadores
│   │   ├── ui/                      # componentes shadcn/ui y primitivas del design system
│   │   ├── i18n/                    # mensajes es-MX
│   │   └── lib/                     # utilidades puras (cn, formatters)
│   ├── middleware.ts                # Protección de rutas, refresh de sesión
│   └── env.ts                       # Validación de variables de entorno
├── tests/
│   ├── e2e/                         # Playwright
│   └── mocks/                       # MSW handlers y fixtures sin datos reales
├── .storybook/
├── docs/                            # ADRs, guía de módulos, convenciones
├── Dockerfile
├── compose.yaml
├── components.json                  # configuración shadcn/ui
├── tailwind.config.ts / globals.css
├── eslint.config.mjs
├── tsconfig.json
└── README.md
```

**Reglas:**

- `app/` contiene páginas delgadas: obtienen parámetros, instancian el módulo y renderizan un componente de `presentation`. Nada de lógica.
- Los alias de importación (`@/modules/*`, `@/shared/*`) son obligatorios; prohibidos los imports relativos que crucen módulos.

---

## 5. Estructura interna de un módulo

Todos los módulos siguen el mismo patrón. Ejemplo con `transactions`:

```text
modules/transactions/
├── domain/
│   ├── entities/            # Transaction, TransactionCategory, LedgerRow
│   ├── value-objects/       # TransactionType, TransactionStatus
│   ├── services/            # classifyForDisplay(), buildLedgerGrouping() (puros)
│   └── errors.ts
├── application/
│   ├── dto/                 # CreateTransactionInput, LedgerFilters, LedgerResult
│   ├── ports/               # TransactionRepository (reader/writer)
│   └── use-cases/           # registerTransaction, voidTransaction, getLedger
├── infrastructure/
│   ├── http-transaction.repository.ts
│   ├── mappers.ts           # DTO API (strings) <-> entidades de dominio (Money, fechas)
│   └── query-keys.ts
├── presentation/
│   ├── components/          # LedgerTable, TransactionForm, QuickAddDialog, TotalsBar
│   ├── hooks/               # useLedger, useRegisterTransaction (envuelven TanStack Query)
│   ├── forms/               # schemas Zod y valores por defecto
│   └── pages/               # LedgerPage, TransactionDetailPage
├── module.ts                # composition root: conecta repositorio -> casos de uso
└── index.ts                 # API pública del módulo (único punto de importación externo)
```

**Flujo típico:** `LedgerPage` → `useLedger` (hook) → `getLedger` (caso de uso) → `TransactionRepository` (puerto) → `HttpTransactionRepository` (infraestructura) → BFF → FastAPI. La respuesta vuelve mapeada a entidades de dominio con `Money` como objeto de valor.

---

## 6. Módulos y requerimientos funcionales

Cada módulo consume los endpoints de `/api/v1` descritos en el backend. Los identificadores `FE-*` son trazables a los `FR-*` del documento del backend.

### 6.1 Identity (`identity`)

- **FE-ID-001:** Pantallas de registro, inicio de sesión, recuperación y restablecimiento de contraseña (token de un solo uso con expiración) y verificación de correo. *(FR-ID-001, 002, 003, 007)*
- **FE-ID-002:** Mientras el correo no esté verificado, mostrar un aviso persistente y deshabilitar las operaciones sensibles que indique la API, explicando el motivo.
- **FE-ID-003:** Renovación de sesión transparente (refresh rotatorio) en el BFF; si el refresh falla, redirigir a login conservando la ruta de destino.
- **FE-ID-004:** Cerrar sesión y cerrar todas las sesiones; ambas limpian la caché de TanStack Query y el estado local. *(FR-ID-006)*
- **FE-ID-005:** Perfil del usuario (`GET/PATCH /users/me`): nombre, zona horaria, preferencias de visualización.
- **FE-ID-006:** Manejo explícito de `429` (rate limiting) con mensaje y tiempo de espera; nunca revelar si un correo existe en recuperación de contraseña.
- **FE-ID-007:** Validación de fortaleza de contraseña en el formulario (informativa; la API es la autoridad).

### 6.2 Catálogos (`catalog`)

- **FE-CAT-001:** Selector de institución con búsqueda, y opción «crear institución personalizada» cuando no exista. *(FR-FI-001, 003)*
- **FE-CAT-002:** Los tipos de producto se cargan de `GET /financial-product-types`; **prohibido** codificar bancos, emisores o tipos en enums rígidos. *(FR-FI-004)*
- **FE-CAT-003:** Mostrar productos activos/archivados sin perder historial. *(FR-FI-005)*

### 6.3 Cuentas y productos (`accounts`)

- **FE-ACC-001:** Lista de cuentas (débito, ahorro, inversión, efectivo, otros) con alias, institución, saldo, tasa vigente y estado; vista de tarjetas y de tabla.
- **FE-ACC-002:** Crear/editar/archivar productos con formulario **dinámico por tipo** (registro de configuraciones por tipo, no condicionales dispersos). Solo alias, institución, tipo, moneda (MXN), fecha de apertura y, cuando aplique, últimos cuatro dígitos. *(FR-PF-001 a 004)*
- **FE-ACC-003:** Mostrar por separado **saldo capturado manualmente**, **saldo calculado por movimientos** y **saldo conciliado**, indicando cuál usa cada cálculo. *(FR-ACC-001B)*
- **FE-ACC-004:** Diálogo «Actualizar saldo» (`POST /accounts/{id}/balance-adjustments`) que deja claro que genera un **ajuste/conciliación** y no un ingreso o gasto. *(FR-ACC-001A, §18.2)*
- **FE-ACC-005:** Configuración de tasa (valor, unidad, tipo nominal/efectiva, capitalización, abono), topes, tramos y vigencias; el formulario **impide** capturar una tasa sin unidad y periodo. *(FR-ACC-002 a 004, FR-YIELD-001)*
- **FE-ACC-006:** Historial de cambios de tasas, límites y condiciones. *(FR-PF-005, FR-ACC-008)*
- **FE-ACC-007:** Indicador de «fecha de última actualización» por saldo y tasa, con aviso visual cuando el dato esté desactualizado (umbral configurable). *(FR-YIELD-013)*

### 6.4 Tarjetas de crédito (`credit-cards`)

- **FE-CC-001:** Lista y detalle: emisor, alias, últimos cuatro dígitos, límite, saldo utilizado, disponible y saldo al último corte. *(FR-CC-001 a 003)*
- **FE-CC-002:** Indicador de utilización de crédito con umbrales visuales (barra de progreso semántica). *(FR-CC-006)*
- **FE-CC-003:** Calendario de cortes y pagos (`payment-calendar`) en vista de lista y de mes. *(FR-CC-007)*
- **FE-CC-004:** Formulario de pago (`POST /credit-cards/{id}/payments`) parcial o total, con cuenta de origen; informa que el pago **reduce deuda y saldo de cuenta pero no es gasto**. *(FR-CC-008, §18.2)*
- **FE-CC-005:** Captura de pago mínimo y **pago para no generar intereses** desde el estado de cuenta; la UI nunca lo infiere del saldo. *(FR-CC-005, 011)*
- **FE-CC-006:** Compras a meses sin intereses: monto original, mensualidad, plazo, mensualidades pagadas y saldo pendiente; diferenciar compra normal, MSI, promoción y disposición de efectivo. *(FR-CC-009, 010)*
- **FE-CC-007:** Tasa ordinaria, moratoria, CAT informativo y comisiones como campos opcionales. *(FR-CC-004)*

### 6.5 Deudas y préstamos (`debts`)

- **FE-DEBT-001:** Lista y detalle: acreedor, tipo, saldo pendiente, tasa, cuota/pago requerido y próximo vencimiento. *(FR-DEBT-001 a 003)*
- **FE-DEBT-002:** Distinguir visualmente deuda **revolvente** de préstamo **amortizable**. *(FR-DEBT-008)*
- **FE-DEBT-003:** Tabla de amortización (`/debts/{id}/amortization`) con panel de **supuestos visibles**; si faltan datos, mostrar qué falta en lugar de un cálculo inventado. *(FR-DEBT-005, 006, §7.5)*
- **FE-DEBT-004:** Registro de pagos y abonos extraordinarios (`POST /debts/{id}/payments`). *(FR-DEBT-004)*
- **FE-DEBT-005:** Historial de versiones de condiciones. *(FR-DEBT-007)*

### 6.6 Movimientos y libro (`transactions`)

Es el módulo central; el flujo principal del producto.

- **FE-TX-001 — Captura rápida:** diálogo global (`Ctrl/⌘ + K` o `N`) para registrar ingreso, gasto, compra, pago, transferencia, interés, comisión o ajuste con fecha por defecto en hoy, última cuenta usada y foco inicial en monto. *(FR-TX-001, 008)*
- **FE-TX-002 — Libro tipo Excel:** tabla cronológica (`GET /ledger`) con columnas fecha, concepto, categoría, cuenta/tarjeta, tipo y monto; ordenamiento, filtros, búsqueda, columnas configurables y **virtualización** para miles de filas. *(FR-AN-011)*
- **FE-TX-003 — Filtros:** fecha, cuenta, institución, categoría, tipo y monto; todos persistidos en la URL.
- **FE-TX-004 — Totales y agrupación:** agrupar por día, semana o mes con subtotales (ingresos, gastos, neto) devueltos por la API; barra de totales fija.
- **FE-TX-005 — Edición:** edición en línea de celdas simples y en panel lateral para el detalle; navegación con teclado (flechas, Enter, Esc). *(FR-TX-009)*
- **FE-TX-006 — Anulación:** `DELETE` se presenta como **«Anular»**; el movimiento anulado se muestra tachado/filtrable, con historial de auditoría visible. Confirmación obligatoria. *(FR-TX-009)*
- **FE-TX-007 — Reglas contables en la UI (§18.2):**
  - Una **transferencia** entre cuentas propias requiere origen y destino y se etiqueta como «neutra» (no suma a ingresos ni gastos).
  - Un **pago de tarjeta** se etiqueta como pago de deuda, no como gasto de consumo.
  - Un **ajuste de saldo** se muestra como ajuste/conciliación.
  - Un **interés abonado** se muestra como ingreso financiero real.
- **FE-TX-008 — Categorías:** CRUD de categorías y subcategorías personalizadas, con selector jerárquico. *(FR-TX-004)*
- **FE-TX-009 — Conciliación:** comparar saldo calculado contra saldo reportado por el usuario y ofrecer crear el ajuste. *(FR-TX-007)*
- **FE-TX-010 — Idempotencia:** cada creación envía una `Idempotency-Key` generada por intento, para evitar duplicados por doble clic o reintento.
- **FE-TX-011:** Estados vacío, carga (skeletons), error con reintento y resultados parciales claramente definidos.
- **FE-TX-012 (fase posterior):** importación CSV (previsualizar, mapear columnas, validar, confirmar). La carpeta del flujo existe como módulo oculto tras *feature flag*.

### 6.7 Rendimientos (`yields`)

- **FE-YLD-001:** Lista y edición de reglas de rendimiento (`/yield-rules`) con valor, unidad, tipo, vigencia, fuente y fecha de captura. *(FR-YIELD-001 a 005)*
- **FE-YLD-002:** Simulador (`POST /yield-calculations/preview`) con saldo, tasa, días y base de días (365/360) editables; muestra el resultado y los supuestos.
- **FE-YLD-003:** Historial por cuenta (`/accounts/{id}/yield-history`) con **snapshots** y explicación del cálculo: periodo, saldo base, tasa aplicada, retenciones consideradas y fecha de cálculo. *(FR-YIELD-007, 008)*
- **FE-YLD-004:** Mostrar **siempre por separado** rendimiento estimado (diario, mensual, anual) y rendimiento realmente abonado; rotular lo estimado con una etiqueta «Estimado» y un texto que aclare que no es garantía ni dinero recibido. *(FR-ACC-007, FR-YIELD-010, 012)*
- **FE-YLD-005:** Tras cambiar saldo, tasa o condiciones, refrescar el cálculo vigente; los resultados históricos no cambian. *(FR-YIELD-009)*

### 6.8 Presupuestos y metas (`budgets`, `goals`)

- **FE-BUD-001:** Presupuesto mensual por categoría con gasto real vs. presupuestado y estado (en rango, cerca, excedido). *(FR-BUD-001, 002)*
- **FE-GOAL-001:** Objetivos de ahorro con monto objetivo, fecha meta, aportaciones y avance; la aportación periódica sugerida se rotula como **simulación**. *(FR-BUD-003 a 005)*

### 6.9 Recordatorios (`reminders`)

- **FE-REM-001:** Crear recordatorios de corte, pago, vencimiento y metas, con anticipación y recurrencia; marcar como atendido. *(FR-REM-001 a 003)*
- **FE-REM-002:** Centro de notificaciones en la barra superior con próximos vencimientos; el canal de notificación externo (correo/push) queda como extensión futura.

### 6.10 Dashboard (`dashboard`)

- **FE-DASH-001:** Resumen (`GET /dashboard/summary`): dinero en cuentas, deuda total, gasto del mes, rendimiento estimado del día y del mes. *(§18.1)*
- **FE-DASH-002:** Patrimonio neto (activos menos pasivos) y su evolución (`/analytics/net-worth`).
- **FE-DASH-003:** Flujo de efectivo mensual (`/analytics/cash-flow`) y comparación entre periodos.
- **FE-DASH-004:** Distribución de gastos por categoría; intereses pagados vs. rendimientos recibidos.
- **FE-DASH-005:** Próximos pagos, cortes y vencimientos.
- **FE-DASH-006:** Cada tarjeta del dashboard muestra su fecha de última actualización y una insignia **Capturado / Calculado / Estimado**. *(FR-AN-009, 010)*
- **FE-DASH-007:** Filtros globales de periodo, cuenta, institución y categoría. *(FR-AN-008)*

### 6.11 Configuración e integraciones

- **FE-SET-001:** Preferencias (tema, formato de fecha, primer día de semana, columnas del libro, umbral de datos desactualizados).
- **FE-INT-001:** El módulo `integrations` existe como frontera arquitectónica con puertos y sin UI visible en el MVP (`NEXT_PUBLIC_FEATURE_INTEGRATIONS=false`). La captura manual siempre se mantiene como alternativa. *(FR-INT-009)*

---

## 7. Mapa de rutas

| Ruta | Módulo | Descripción | Endpoints principales |
| --- | --- | --- | --- |
| `/login`, `/register` | identity | Acceso | `/auth/login`, `/auth/register` |
| `/forgot-password`, `/reset-password` | identity | Recuperación | `/auth/password/forgot`, `/auth/password/reset` |
| `/dashboard` | dashboard | Resumen | `/dashboard/summary`, `/analytics/*` |
| `/ledger` | transactions | Libro tipo Excel | `/ledger`, `/transactions` |
| `/ledger/[transactionId]` | transactions | Detalle (panel lateral) | `/transactions/{id}` |
| `/accounts`, `/accounts/[id]` | accounts | Cuentas y rendimientos | `/accounts`, `/financial-products` |
| `/credit-cards`, `/credit-cards/[id]` | credit-cards | Tarjetas y calendario | `/credit-cards`, `/payment-calendar` |
| `/debts`, `/debts/[id]` | debts | Deudas y amortización | `/debts`, `/amortization` |
| `/yields` | yields | Reglas y simulador | `/yield-rules`, `/yield-calculations/preview` |
| `/budgets`, `/goals` | budgets, goals | Presupuestos y metas | `/budgets`, `/goals` |
| `/reminders` | reminders | Recordatorios | `/reminders` |
| `/settings` | identity | Perfil y preferencias | `/users/me` |

Las rutas autenticadas se protegen en `middleware.ts` y en el layout `(app)`; los datos nunca dependen de un `userId` enviado por el cliente (el aislamiento lo aplica la API con la sesión).

---

## 8. Integración con la API

- **FE-API-001 — Contrato:** tipos y cliente generados desde el OpenAPI de FastAPI con un script (`pnpm api:generate`); el CI falla si los tipos generados están desactualizados respecto al esquema.
- **FE-API-002 — BFF:** los *route handlers* en `app/api/*` reenvían a `/api/v1`, adjuntan el access token desde la cookie `HttpOnly` y gestionan el refresh rotatorio. El navegador solo conoce rutas del mismo origen.
- **FE-API-003 — Cookies:** `HttpOnly`, `Secure` y `SameSite` apropiado; protección CSRF definida (token doble o verificación de `Origin`) para mutaciones.
- **FE-API-004 — Errores:** mapeo central de errores de la API a errores de aplicación tipados (`ValidationError`, `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`, `RateLimited`, `ServerError`, `NetworkError`) con mensajes en español; los errores de campo se enlazan al formulario.
- **FE-API-005 — Paginación:** todas las colecciones usan paginación del servidor; el libro usa paginación por cursor o página con scroll infinito virtualizado.
- **FE-API-006 — Dinero y tasas:** los montos y tasas llegan y se envían como cadenas decimales; el mapper los convierte a `Money`/`Rate` (basados en `decimal.js`) y nunca a `number`. Formateo único en `formatMoney()` (MXN, `es-MX`).
- **FE-API-007 — Fechas:** el transporte es ISO 8601 en UTC; la presentación usa la zona horaria del usuario. Las fechas de corte/pago son fechas de calendario (sin hora) y no se desplazan por zona.
- **FE-API-008 — Idempotencia y reintentos:** reintentos automáticos solo para lecturas; las escrituras se reintentan únicamente con `Idempotency-Key`.
- **FE-API-009 — Observabilidad:** propagar un `X-Request-ID` y mostrarlo en errores inesperados para soporte.

---

## 9. Gestión de estado y datos

- **FE-STATE-001:** El estado del servidor vive **solo** en TanStack Query; no se duplica en Zustand ni en `useState`.
- **FE-STATE-002:** Claves de consulta centralizadas por módulo (`query-keys.ts`), jerárquicas y tipadas.
- **FE-STATE-003:** Invalidación explícita tras mutaciones. Registrar un movimiento invalida libro, saldos de cuentas/tarjetas, dashboard y rendimientos afectados; las vistas derivadas se recalculan desde la API, no en el cliente. *(FR-TX-009)*
- **FE-STATE-004:** Actualizaciones optimistas únicamente en acciones de bajo riesgo (marcar recordatorio atendido); en dinero, esperar la confirmación del servidor y mostrar un estado «guardando».
- **FE-STATE-005:** `staleTime` por tipo de dato (catálogos largo, saldos y libro corto); prefetch en Server Components para la primera carga.
- **FE-STATE-006:** El estado de URL (filtros, orden, página, pestaña) es la fuente de verdad de las vistas con filtros.

---

## 10. Formularios y validación

- **FE-FORM-001:** Todos los formularios usan React Hook Form + Zod; el esquema vive en `presentation/forms` del módulo y se reutiliza para tipos.
- **FE-FORM-002:** La validación del cliente es **de experiencia de usuario** (formato, obligatoriedad, rangos evidentes). Las reglas de negocio las decide la API; sus errores se mapean a los campos.
- **FE-FORM-003:** Campo `MoneyInput` reutilizable: teclado numérico, separadores de miles, dos decimales, valor interno como cadena decimal, sin `float`.
- **FE-FORM-004:** Campo `RateInput` que **exige** valor + unidad (anual/mensual/diaria) + tipo (nominal/efectiva) + vigencia. Un «5» sin unidad es inválido. *(§6.1 del backend)*
- **FE-FORM-005:** Prevención de doble envío: botón con estado de carga e `Idempotency-Key`.
- **FE-FORM-006:** Aviso de cambios sin guardar al salir del formulario.
- **FE-FORM-007:** Formularios accesibles: etiquetas asociadas, mensajes de error con `aria-describedby`, foco en el primer error.
- **FE-FORM-008:** Los formularios por tipo de producto se construyen desde una configuración declarativa (campos, esquema, componentes) para cumplir abierto/cerrado.

---

## 11. Sistema de diseño y UI

### 11.1 shadcn/ui y Tailwind

- Componentes base de shadcn/ui instalados en `shared/ui`: Button, Input, Select, Combobox, Dialog, Sheet, Popover, Dropdown, Tabs, Table, Calendar/DatePicker, Form, Badge, Card, Tooltip, Skeleton, Toast (Sonner), Command, Chart, Progress, Alert, Switch, Checkbox, Separator, Breadcrumb, Sidebar.
- Tokens de diseño (color, radio, tipografía, espaciado) como variables CSS; **tema claro/oscuro** completo.
- Tokens semánticos financieros: `--income`, `--expense`, `--neutral-transfer`, `--estimated`, `--warning-stale`, `--debt`; nunca usar solo el color para comunicar significado (acompañar con icono, signo o texto).
- Variantes con `class-variance-authority`; clases con `cn()`; sin estilos en línea salvo valores dinámicos.

### 11.2 Componentes financieros compartidos

Van en `shared/presentation` y se construyen sobre shadcn/ui:

| Componente | Propósito |
| --- | --- |
| `MoneyText` | Formatea MXN con signo, alineación tabular y color semántico |
| `RateText` | Muestra tasa con unidad y tipo (p. ej. «5.00 % anual nominal») |
| `DataOriginBadge` | Insignia **Capturado / Calculado / Conciliado / Estimado / Abonado** |
| `LastUpdated` | Fecha/hora de última actualización con alerta de dato desactualizado |
| `AssumptionsPanel` | Lista los supuestos de un cálculo (periodo, saldo base, tasa, base de días, retenciones) |
| `EstimateDisclaimer` | Texto estándar: «Estimación basada en los datos capturados; no es un rendimiento garantizado» |
| `DataTable` | Tabla genérica con TanStack Table, orden, filtros, virtualización y selección |
| `StatCard` | Tarjeta de métrica con valor, variación, origen del dato y fecha |
| `EmptyState`, `ErrorState`, `PageHeader`, `ConfirmDialog` | Patrones de UI consistentes |

### 11.3 Layout y navegación

- Shell con sidebar colapsable (escritorio), navegación inferior o *sheet* (móvil), barra superior con búsqueda global (`Command`), botón de captura rápida, notificaciones y menú de usuario.
- Migas de pan en vistas de detalle; títulos de página y metadatos por ruta.
- Diseño **desktop-first** para el libro; en móvil el libro se adapta a lista compacta con detalle en *sheet*.

---

## 12. Reglas de presentación financiera

Estas reglas son obligatorias y deben tener pruebas.

1. **Estimado ≠ real.** Un rendimiento estimado nunca se presenta como dinero recibido; se rotula «Estimado» y se muestra en bloques distintos a los intereses abonados. *(§18, FR-ACC-007)*
2. **Origen del dato visible.** Todo saldo o tasa indica si es capturado, calculado o conciliado, y su fecha de última actualización. *(FR-AN-009)*
3. **Sin duplicar gastos.** Pagos de tarjeta y transferencias entre cuentas propias no se suman a los totales de gasto o ingreso en ninguna vista. *(§18.2)*
4. **Ajustes identificados.** Un ajuste manual de saldo se ve como «Ajuste/Conciliación» y no como ingreso ni gasto.
5. **Supuestos explícitos.** Simulaciones de deuda, amortización y metas muestran sus supuestos; si faltan datos, se pide el dato, no se inventa. *(§7.5, §19)*
6. **Precisión.** Aritmética decimal; el cliente solo formatea. Si se necesita un total en pantalla que la API no entrega, se suma con `Decimal` desde el dominio y se documenta.
7. **Moneda explícita.** Todo monto se muestra con moneda (MXN); los componentes aceptan `currency` aunque el MVP solo use MXN.
8. **Sin números sensibles.** Nunca se muestran ni almacenan números completos de tarjeta/cuenta, CVV ni NIP; solo alias y últimos cuatro dígitos.
9. **Transparencia de redondeo.** Los importes se muestran con el redondeo definido por la API; no se re-redondea en cliente.

---

## 13. Seguridad y privacidad

- **FE-SEC-001:** Tokens solo en cookies `HttpOnly`; nada de `localStorage`/`sessionStorage` para credenciales ni datos financieros.
- **FE-SEC-002:** CSP estricta, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `Permissions-Policy` y HSTS en producción mediante cabeceras de Next.js.
- **FE-SEC-003:** Sanitización y escape de textos libres (concepto, notas); prohibido `dangerouslySetInnerHTML` con datos del usuario.
- **FE-SEC-004:** Rutas protegidas en `middleware.ts` y verificación de sesión en Server Components; el cliente nunca decide autorización.
- **FE-SEC-005:** No registrar tokens, contraseñas ni datos financieros en logs, *analytics*, Sentry u otros servicios; aplicar *scrubbing*.
- **FE-SEC-006:** Variables públicas (`NEXT_PUBLIC_*`) sin secretos; validación de entorno con Zod al arrancar.
- **FE-SEC-007:** Dependencias con `pnpm audit`/Dependabot y actualización controlada; lockfile obligatorio.
- **FE-SEC-008:** Ocultar importes con un modo «privacidad» (enmascarar cifras) útil en público.
- **FE-SEC-009:** Tras cerrar sesión o expirar, limpiar la caché de datos del cliente.
- **FE-SEC-010:** Fixtures, mocks y capturas de pantalla sin datos financieros reales.

---

## 14. Requerimientos no funcionales

- **NFR-FE-001 Mantenibilidad:** módulos pequeños, bajo acoplamiento y límites verificados automáticamente.
- **NFR-FE-002 Testabilidad:** dominio y casos de uso testeables sin React, Next.js ni red.
- **NFR-FE-003 Rendimiento:** presupuesto de Core Web Vitals (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1) en un perfil de equipo medio; carga diferida (`dynamic`) de gráficas y vistas pesadas; el libro virtualizado responde con 10 000 filas.
- **NFR-FE-004 Accesibilidad:** WCAG 2.2 AA; navegación completa por teclado; contraste suficiente en ambos temas; tablas con semántica correcta; `prefers-reduced-motion` respetado.
- **NFR-FE-005 Internacionalización:** todos los textos en `next-intl` (`es-MX`); fechas, números y moneda con `Intl`.
- **NFR-FE-006 Responsividad:** breakpoints móvil, tablet y escritorio verificados en pruebas visuales/E2E.
- **NFR-FE-007 Resiliencia:** `error.tsx` y *error boundaries* por sección; estados de red caída; reintentos controlados; página `not-found`.
- **NFR-FE-008 Observabilidad:** reporte de errores con *scrubbing* de datos sensibles, métricas Web Vitals y propagación de `X-Request-ID`.
- **NFR-FE-009 Portabilidad:** entorno reproducible con Docker y variables de entorno documentadas.
- **NFR-FE-010 Compatibilidad:** navegadores modernos vigentes (Chrome, Edge, Firefox, Safari) y dos versiones recientes de iOS/Android.
- **NFR-FE-011 Documentación:** README, ADRs breves por decisión relevante y Storybook de componentes compartidos.

---

## 15. Estrategia de pruebas

| Nivel | Qué se prueba | Herramientas |
| --- | --- | --- |
| **Unitarias de dominio** | `Money`, `Rate`, clasificación de movimientos, agrupaciones, formateadores | Vitest |
| **Casos de uso** | Orquestación con repositorios en memoria (fakes) | Vitest |
| **Mappers/infraestructura** | API ↔ dominio, manejo de errores, decimales como cadena | Vitest + MSW |
| **Componentes** | Formularios, tablas, estados vacío/carga/error, accesibilidad | Testing Library + `jest-axe` |
| **Contrato** | Tipos generados vs. OpenAPI vigente | Script de CI |
| **Integración de módulo** | Página completa con MSW (libro, tarjetas, rendimientos) | Vitest + MSW |
| **E2E** | Registro → crear cuenta → registrar movimientos → ver dashboard; aislamiento de sesión; expiración de token | Playwright |
| **Accesibilidad** | Flujos clave con auditoría automática | `@axe-core/playwright` |
| **Regresión visual** | Componentes financieros compartidos y temas | Storybook + Playwright/Chromatic (opcional) |
| **Reglas de presentación (§12)** | Transferencias/pagos fuera de totales, etiquetas Estimado/Abonado, decimales, redondeo | Vitest + Playwright |

**Umbrales:** cobertura mínima de 90 % en `domain` y `application`, 70 % global; los flujos críticos (login, captura, libro, pago de tarjeta) cubiertos por E2E. Las pruebas no usan datos financieros reales.

---

## 16. Calidad de código, CI y despliegue

### 16.1 Calidad

- `tsc --noEmit` en modo `strict` (incluyendo `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`).
- ESLint con reglas de React Hooks, accesibilidad (`jsx-a11y`), importación ordenada y **límites de arquitectura** (`boundaries`/`dependency-cruiser`).
- Prettier con plugin de Tailwind para ordenar clases.
- Husky + lint-staged en *pre-commit*; Conventional Commits y PR con checklist.
- Complejidad ciclomática y tamaño de archivo/componente con límites de lint.
- Un ADR breve por decisión relevante (BFF, TanStack Query, `Money`, estructura modular).

### 16.2 CI (GitHub Actions o equivalente)

1. Instalación con lockfile congelado.
2. `lint`, `typecheck`, verificación de límites de módulos.
3. Verificación de que los tipos de API generados están al día.
4. Pruebas unitarias/integración con cobertura.
5. `next build` y análisis de tamaño de *bundle*.
6. Playwright (E2E y accesibilidad) contra el backend levantado con Docker Compose y base de datos de prueba.
7. Auditoría de dependencias.

### 16.3 Docker

- `Dockerfile` multi-stage (deps → build → runner) con `output: "standalone"`, imagen base oficial con versión fijada y usuario no-root.
- `.dockerignore` que excluya `.git`, `node_modules`, `.next`, `.env*` y artefactos de prueba.
- Servicio `web` en el `compose.yaml` del proyecto, dependiente del servicio `api` con `healthcheck`.
- Sin secretos dentro de la imagen; configuración por variables de entorno.

### 16.4 Variables de entorno

| Variable | Uso |
| --- | --- |
| `API_BASE_URL` | URL interna del backend (solo servidor) |
| `NEXT_PUBLIC_APP_NAME` | Nombre de la aplicación |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Locale por defecto (`es-MX`) |
| `NEXT_PUBLIC_FEATURE_INTEGRATIONS` | Activa módulo de integraciones (falso en MVP) |
| `NEXT_PUBLIC_FEATURE_CSV_IMPORT` | Activa importación CSV (falso en MVP) |
| `SESSION_COOKIE_NAME` / `SESSION_COOKIE_SECURE` | Configuración de cookies de sesión |
| `NEXT_PUBLIC_STALE_DATA_DAYS` | Días para marcar un dato como desactualizado |
| `LOG_LEVEL` | Nivel de logs del servidor |

Las variables se validan con Zod en `env.ts`; el `.env.example` solo trae valores no secretos.

---

## 17. Fases de implementación

Alineadas con las fases del backend para poder avanzar en paralelo.

### Fase 0 — Fundaciones

- Repositorio, Next.js + TypeScript estricto, Tailwind, shadcn/ui, alias y reglas de límites.
- Cliente OpenAPI generado, BFF base, validación de entorno, i18n, tema claro/oscuro.
- `shared/domain` (`Money`, `Rate`, `DateRange`), `shared/ui`, shell y navegación.
- ESLint, Prettier, Vitest, Playwright, Husky, CI y Docker inicial. Storybook base.

### Fase 1 — Identidad y sesión

- Registro, login, refresh transparente, logout, recuperación de contraseña, verificación de correo, perfil.
- Middleware de rutas protegidas, manejo de 401/429, limpieza de caché.

### Fase 2 — Libro y cuentas

- Catálogos, productos y cuentas dinámicas, actualización manual de saldo.
- Captura rápida de movimientos, categorías, libro tipo Excel con filtros, agrupación y totales, edición y anulación.

### Fase 3 — Crédito y deudas

- Tarjetas (cortes, pagos, utilización, MSI) y calendario de pagos.
- Deudas, abonos y tabla de amortización con supuestos.

### Fase 4 — Motor de rendimientos

- Reglas de tasa con vigencias, simulador, historial y snapshots, panel de supuestos, estimado vs. abonado.

### Fase 5 — Dashboard

- Resumen, patrimonio neto, flujo de efectivo, distribución de gastos, presupuestos, metas y recordatorios.

### Fase 6 — Importación CSV (opcional)

- Flujo de previsualización, mapeo de columnas, validación y reporte de errores tras *feature flag*.

### Fase 7 — Integraciones opcionales

- UI de conexiones, consentimiento, estado de sincronización y revocación, solo si el backend las habilita.

---

## 18. Criterios de aceptación del MVP

El frontend se considera funcional cuando:

- Se levanta junto con API y PostgreSQL mediante Docker Compose y se conecta sin cambios de código.
- Un usuario puede registrarse, verificar su correo, iniciar sesión, mantener la sesión con refresh y cerrar sesión (una o todas).
- Puede crear y administrar cuentas, tarjetas y deudas personalizadas sin que existan enums rígidos de bancos o productos.
- Puede registrar ingresos, gastos, compras, pagos, transferencias y ajustes desde la captura rápida, con teclado y sin duplicados por doble envío.
- El libro tipo Excel permite filtrar, ordenar, agrupar por día/semana/mes y ver totales, con 10 000 filas fluidas.
- Puede actualizar manualmente saldos y tasas, y ve rendimientos diarios y mensuales estimados con supuestos visibles.
- Estimado y abonado, capturado y calculado se distinguen visualmente en todas las vistas.
- Transferencias y pagos de tarjeta no inflan los totales de gasto o ingreso.
- El dashboard muestra patrimonio neto, deuda total, gasto del mes, rendimiento del día y del mes, y próximos pagos.
- Ningún token ni dato financiero se almacena en el almacenamiento del navegador; los datos de otro usuario nunca aparecen tras cambiar de sesión.
- Cumple WCAG 2.2 AA en los flujos clave y los presupuestos de Core Web Vitals.
- CI en verde: lint, tipos, límites de arquitectura, pruebas, build y E2E.
- README explica instalación, variables de entorno, generación de tipos de API, pruebas, estructura modular y decisiones (ADRs).

---

## 19. Decisiones por confirmar antes de implementar

1. **Autenticación en el navegador:** BFF con cookies `HttpOnly` (recomendado) frente a tokens manejados por el cliente; requiere que el backend acepte el modelo elegido y defina la protección CSRF.
2. **Renderizado:** nivel de uso de Server Components y prefetch frente a un enfoque mayoritariamente de cliente con TanStack Query.
3. **Paginación del libro:** cursor o páginas; el backend debe confirmar el formato de paginación y totales agrupados.
4. **Idempotencia:** confirmar que el backend soporta `Idempotency-Key` en las escrituras de movimientos y pagos.
5. **Formato de errores:** confirmar el esquema único de errores de la API para el mapeo a formularios.
6. **Librería de decimales:** `decimal.js` o `big.js`; fijar una y documentar el modo de redondeo.
7. **Alcance móvil:** web responsive en el MVP; PWA instalable como mejora posterior.
8. **Monorepo o repositorio separado:** el frontend puede vivir junto al backend o en un repositorio independiente; afecta CI y generación de tipos.
9. **Storybook y regresión visual:** incluir desde la Fase 0 o posponer.

---

## 20. Instrucción para el equipo de desarrollo

Implementar por fases y entregar código ejecutable, no esqueletos. Cada módulo debe incluir su dominio, casos de uso, repositorios, componentes, validaciones, pruebas y la documentación de lo que realmente implemente. Priorizar claridad, seguridad, precisión financiera y accesibilidad sobre abstracciones prematuras. Toda regla de presentación financiera debe tener definición explícita, ejemplos y pruebas automatizadas. No asumir datos, tasas ni condiciones contractuales que el usuario no haya proporcionado.

**Resultado esperado:** un frontend modular, seguro, accesible y mantenible que haga cómodo capturar y entender las finanzas personales, listo para incorporar importación e integraciones bancarias sin reescribir lo existente.
