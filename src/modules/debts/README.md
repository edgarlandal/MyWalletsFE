# Módulo de tarjetas y deudas

## Alcance

El módulo presenta tarjetas y deudas y captura cambios manuales. La API es la fuente de verdad para saldos disponibles, utilización, vencimientos, estado del ciclo, excedentes y amortización. El navegador solo valida formato; en el modo MSW los handlers emulan una API con fixtures ficticios para desarrollo.

## Rutas y componentes

- `/debts`: lista de tarjetas/deudas en tarjetas o tabla, filtros, orden, cursor y vista de privacidad persistidos en URL cuando aplica.
- `/debts/[debtId]`: saldo y origen, ciclo actual, pagos anulables, calendario, MSI, amortización y recordatorios.
- `/notifications`: filtros paginados y acciones para marcar leída o posponer.
- Barra superior: centro compacto de notificaciones.

`app/` solo resuelve rutas. `presentation/` contiene páginas, formularios, componentes financieros y hooks Query. `application/` define contratos, puertos y casos de uso. `infrastructure/` adapta el contrato HTTP y centraliza las claves de cache. `module.ts` compone el adaptador HTTP con los casos de uso.

## Decisiones y supuestos abiertos

1. Un pago mínimo cubierto se presenta como «Pago mínimo cubierto»; no se infiere que el ciclo esté pagado.
2. El endpoint de saldo a favor está anidado bajo la deuda y su solicitud requiere `amount` y `cycle_id`, así que el MVP solo lo aplica a esa deuda/ciclo.
3. Las colecciones usan `{ items, next_cursor, total }` y filtros/orden se serializan en la URL.
4. Los avisos aparecen en el shell y en `/notifications`.
5. La respuesta de deuda y los campos de escritura se derivaron del contrato incluido en la tarea. `annual_rate`, `rate_type`, `payment_amount`, `term_months`, `notes`, el formato de recordatorios y varios cuerpos de escritura no están publicados por el backend actual; están marcados como provisionales en `application/contracts.ts` y deben alinearse con OpenAPI antes de activar producción.
6. El contrato dado no incluye una ruta para obtener ciclos históricos con un cursor documentado, cuentas para seleccionar como origen, alta de emisores, vigencia/unidad de tasa, ni detalle del esquema de amortización. Se muestran únicamente datos devueltos y no se inventan cálculos.
7. Al no haber un endpoint público de cuentas exportado por el módulo financiero, `source_account_id` queda opcional en el contrato y el detalle aún no ofrece selector de cuenta. Esta integración requiere primero una API pública de lectura de cuentas.
8. MSW modifica estado solo dentro de memoria y nunca usa datos financieros reales. `NEXT_PUBLIC_USE_MOCKS=true` también habilita un usuario local ficticio para renderizado server-side.

## Mapa de dependencias

```text
Next routes -> Debt presentation -> Debt application -> Debt ports
                                      ^                    ^
                                      |                    |
                         module.ts -> HTTP repository -> BFF -> API
```

No hay cálculos financieros en la UI. Los `Decimal` del componente de utilización solo formatean el ratio ya entregado por API. `Rate` convierte el porcentaje de entrada al formato decimal de transporte.

## Ventajas y costos

**Ventajas:** el contrato y estado remoto están centralizados; los formularios cambian por configuración de tipo de deuda; las mutaciones monetarias esperan respuesta y envían claves de idempotencia; la UI distingue estimado, capturado y saldo a favor; MSW deja explorar flujos sin backend.

**Costos/riesgos:** hasta que el backend publique OpenAPI para deudas, los DTOs manuales pueden desviarse. La emulación MSW no prueba consistencia concurrente ni reglas reales del servidor. El selector de cuentas y búsqueda de emisores están limitados por endpoints faltantes. El detalle agrupa varias secciones que conviene dividir en componentes al estabilizar sus contratos.

## Siguiente implementación

- Publicar OpenAPI para deudas, recordatorios y movimientos; regenerar tipos y quitar los DTOs provisionales.
- Exponer lectura de cuentas, catálogo de emisores y vigencia/unidad de tasas.
- Definir cursores y respuestas paginadas para pagos/ciclos/MSI.
- Completar errores de campo en cada formulario, cambiar el diálogo a una primitiva Radix y agregar navegación/foco/restauración WCAG.
- Añadir Storybook cuando se defina una configuración compatible con Next 16 y Tailwind 4.
- Completar auditoría axe del flujo E2E, pruebas de regresión de 429/409/422 y revisar cobertura de dominio/aplicación en CI.

## Verificación

```powershell
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm e2e
corepack pnpm build
```

`pnpm e2e` requiere el browser Chromium de Playwright y ejecuta Next con MSW. El detalle de los endpoints y contratos actuales está en `application/contracts.ts` y `infrastructure/debt-http-repository.ts`.
