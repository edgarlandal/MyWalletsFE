# ADR 0004: módulo de deudas con adaptador HTTP y MSW

- Estado: aceptado para desarrollo; contrato pendiente de confirmación con backend.
- Fecha: 2026-12-13.

## Contexto

La solicitud requiere desarrollar tarjetas, deudas, ciclos, pagos y notificaciones en paralelo al backend. La tarea aporta un contrato de endpoint, pero el backend disponible no implementa todavía estas rutas.

## Decisión

Implementar el módulo siguiendo capas de presentación, aplicación e infraestructura, con DTOs temporales concentrados en `contracts.ts`. Mantener el repositorio HTTP apuntando al BFF del mismo origen. Usar MSW, habilitado solo explícitamente con `NEXT_PUBLIC_USE_MOCKS=true`, para los flujos locales.

## Consecuencias

- Se puede revisar la experiencia y ejercitar las mutaciones sin enviar información financiera real.
- El formato del contrato manual necesita sustituirse/validarse contra OpenAPI antes de producción.
- MSW confirma integración frontend-adaptador y no reemplaza pruebas de API, autorización o concurrencia.
- El usuario ficticio solo existe en modo mock y el proxy/API reales siguen usando su sesión HttpOnly.
