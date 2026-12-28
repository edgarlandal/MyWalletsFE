# Correcciones de la auditoría: plan de implementación

> **Para agentes:** SUB-SKILL OBLIGATORIA: usa superpowers:subagent-driven-development o superpowers:executing-plans para ejecutar este plan tarea por tarea. Los pasos usan casillas (`- [ ]`).

**Objetivo:** corregir los 18 hallazgos de la auditoría del 2026-12-27, empezando por seguridad y dinero.

**Arquitectura:** correcciones pequeñas dentro de las capas actuales (presentation → application → infrastructure). No se añaden dependencias. Lo que exige cambiar el backend queda separado en la fase 5.

**Tecnologías:** Next 16.5.1, React 19, TanStack Query 5, Zod 4, Vitest 5, MSW 2, Playwright.

**Especificación:** la auditoría se entregó en la conversación; la tabla siguiente la resume. `H1` significa hallazgo 1.

| H | Problema | Tarea |
|---|---|---|
| 1 | Redirect abierto en el login | 1 |
| 10 | El BFF sale de `/api/v1`; sin tiempo límite | 2 |
| 3 | Secretos por defecto en el Compose del front | 3 (resuelto al quitar Docker) |
| 4 | Reintentar un pago de deuda lo duplica | 4 (deudas), fase 5 (resto) |
| 5, 9 | Recordatorios borrables; errores mostrados como "sin datos" | 5 |
| 6 | No se pueden editar préstamos ni borrar notas | 6 |
| 7 | Posponer falla en la página de notificaciones | 7 |
| 8 | "Ocultar montos" no cubre toda la app | 8 |
| 12, 13 | E2E rota, sin CI, cobertura engañosa | 9 |
| 11, 18 | Sin CSP; mensualidades fuera del proxy | 10 |
| 14, 17 | Recharts en todas las páginas; historial lleno | 11 |
| 15, 16 | Código muerto; documentación vieja | 12 |
| 2 | Cambio de contraseña sin la actual; sin límite de intentos | 13 (requiere fase 5) |

## Restricciones globales

- Antes de tocar código de Next, leer la guía correspondiente en `node_modules/next/dist/docs/` (`AGENTS.md`).
- Textos de interfaz en español; los módulos que usan `next-intl` los toman de `src/shared/i18n/messages/es-MX.json`.
- Dinero siempre con cadenas decimales y `decimal.js`, nunca `number`.
- `monthly-payments` no importa nada de `@/modules/debts` (regla de ESLint).
- Sin dependencias nuevas.
- Verificación de cada tarea, en paralelo: `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm exec vitest run`. Las tres sin errores antes del commit.
- `next dev` y `next build` reescriben `next-env.d.ts`: no incluirlo en los commits.

## Casos a vigilar

1. Cerrar el diálogo tras un fallo de red y reabrirlo con el mismo pago: debe conservar la clave (tarea 4).
2. Dos pagos iguales a propósito, el segundo tras el éxito del primero: deben registrarse ambos (tarea 4).
3. Recordatorios que fallan al cargar: no se puede guardar encima (tarea 5).
4. Préstamo cuyo pago mensual ya supera el saldo: se puede cambiar el nombre (tarea 6).
5. Montos dentro de textos traducidos ("pagado $X de $Y"): también se ocultan (tarea 8).

---

## Fase 0: preparación

### Tarea 0: punto de partida limpio

Hay trabajo sin confirmar (módulo `receivables`, gráficas y otros). **Requiere permiso del usuario.**

- [x] Crear la rama `fix/auditoria-2026-12`.
- [x] Confirmar ese trabajo en su propio commit: `feat(receivables): add receivables module and charts`.
- [x] Ejecutar la verificación global. Esperado: 55 pruebas pasan.

## Fase 1: seguridad

### Tarea 1: redirect seguro tras el login (H1)

**Archivos:** crear `src/modules/identity/presentation/safe-destination.ts` y `safe-destination.test.ts`; modificar `auth-form.tsx:56-61`.

**Produce:** `safeDestination(next: string | null, origin: string): string`

- [x] **Prueba que falla:**

```ts
const origin = 'https://wallet.example';
it.each(['/\\evil.example', '/\t/evil.example', '//evil.example', 'https://evil.example', 'javascript:alert(1)', '', null])(
  'falls back to the dashboard for %j', (next) => expect(safeDestination(next, origin)).toBe('/dashboard'));
it('keeps an internal path with its query', () => expect(safeDestination('/debts?kind=mortgage', origin)).toBe('/debts?kind=mortgage'));
```

- [x] Implementar: `new URL(next, origin)`; si el origen coincide, devolver `pathname + search + hash`; si no, o si lanza error, `/dashboard`. Una ruta resultante que empiece por `//` también va a `/dashboard`.
- [x] Usarla en `auth-form.tsx` con `window.location.origin`.
- [x] Verificar y confirmar: `fix(auth): only follow same-origin redirects after login`.

### Tarea 2: cerrar el BFF (H10)

**Archivos:** modificar `src/app/api/v1/[...path]/route.ts`, `src/shared/infrastructure/http/server-api.ts`, `route.test.ts`; crear `src/shared/infrastructure/http/same-origin.test.ts` (entorno `node`).

- [x] **Pruebas que fallan** en `route.test.ts`:
  - Con `path` igual a `['..','..','docs']`, `['auth','.','login']`, `['../../docs']`, `['a\\b']` o `['']`: estado 400 y `fetch` no se llama.
  - `['cards','id con espacio']` llama a `.../api/v1/cards/id%20con%20espacio`.
  - Si `fetch` rechaza con `new DOMException('', 'TimeoutError')`: estado 504.
- [x] **Pruebas** en `same-origin.test.ts`: mismo origen → `true`; otro origen → `false`; sin `Origin` y `sec-fetch-site: cross-site` → `false`; `Origin: null` → `false`.
- [x] Implementar: rechazar los segmentos vacíos, `.`, `..` o que contengan `/` o `\`; codificar cada uno con `encodeURIComponent`; añadir `signal: AbortSignal.timeout(15_000)` aquí y en `serverApi`.
- [x] El 504 dice: `El servicio tardó demasiado. Revisa si el cambio se guardó antes de repetirlo.`
- [x] Verificar y confirmar: `fix(bff): reject path escapes and time out upstream calls`.

### Tarea 3: quitar Docker del front (H3)

- [x] Borrar `Dockerfile`, `.dockerignore` y `compose.yaml`, y `output: 'standalone'`. La API y la base se levantan desde `MyWalletsBE`.

## Fase 2: dinero y pérdida de datos

### Tarea 4: pagos de deuda sin duplicados (H4)

**Archivos:** `debts/module.ts`, `debts/presentation/debt-detail-page.tsx`; crear `debts/presentation/debt-detail-page.test.tsx`.

**Consume:** `nextAttempt(previous, body)` de `debt-form.tsx:86`.
**Produce:** `debtsModule.applyCredit(id: string, amount: string, cycleId: string, key: string)`; el archivo de pruebas que amplía la tarea 5.

- [x] Montar la prueba con MSW y proveedores, como en `monthly-payments.test.tsx`.
- [x] **Pruebas que fallan**, comparando la cabecera `Idempotency-Key`:
  - `reuses the key when the same payment is retried after a network error`
  - `keeps the key when the dialog is closed and reopened after a failure`
  - `uses a new key when the amount changes`
  - `uses a new key for an identical payment after a success`
- [x] Implementar: guardar el intento en un `useRef` de `DebtDetailPage` (sobrevive al cierre del diálogo), calcular la clave con `nextAttempt(ref.current, JSON.stringify(payload))` y ponerlo a `null` al tener éxito. Aplicarlo a `payment` y `credit`.
- [x] Verificar y confirmar: `fix(debts): reuse the idempotency key when retrying payments`.

### Tarea 5: cargas fallidas visibles (H5, H9)

**Archivos:** `debt-detail-page.tsx`, `debt-detail-page.test.tsx`, `es-MX.json`.

- [x] **Pruebas que fallan:**
  - Si `/payments` responde 500: aparece "No pudimos cargar esta sección." con botón "Reintentar", y no aparece el texto de `debts.noPayments`.
  - Si `/reminder-settings` responde 500: el botón de editar recordatorios está desactivado y hay "Reintentar".
  - Si `/reminder-settings` responde bien: el diálogo abre con los días guardados marcados.
- [x] Añadir `debts.sectionError` = `No pudimos cargar esta sección.`
- [x] Mostrar el error en ciclos, pagos, calendario, amortización y ciclo vigente. Mientras cargan, no mostrar el texto de vacío.
- [x] Verificar y confirmar: `fix(debts): show load failures and protect reminder settings`.

### Tarea 6: editar préstamos (H6)

**Archivos:** `debt-form.tsx`, `debt-form.test.ts`.

**Produce:**
- `buildDebtSchema(messages, debt?: Pick<Debt, 'current_balance' | 'monthly_payment'>)`: sustituye al booleano `editing`; actualizar las pruebas existentes.
- `toUpdateInput(values: DebtFormValues, debt: Debt): DebtUpdateInput`

- [x] **Pruebas que fallan**, con un préstamo de saldo `500.00` y pago mensual `1500.00`:
  - Editar con `termMonths: ''` y montos sin cambios es válido.
  - Cambiar el pago mensual a `1600.00` da error en `monthlyPayment`.
  - Crear sin plazo sigue dando error en `termMonths`.
  - `toUpdateInput` omite `current_balance` y `monthly_payment` si no cambiaron (`500` equivale a `500.00`) y los incluye si cambiaron.
  - Vaciar notas envía `notes: null`; vaciar los últimos cuatro dígitos envía `last_four_digits: null`.
- [x] Implementar y usar `toUpdateInput` al editar. Omitir los montos importa: si llegan, el backend vuelve a validar el pago mensual y rechaza el cambio.
- [x] Mostrar el error de `notes`, que hoy bloquea el envío sin mensaje al pasar de 500 caracteres.
- [x] Verificar y confirmar: `fix(debts): allow editing loans and clearing notes`.

### Tarea 7: posponer notificaciones (H7)

**Archivos:** `query-hooks.ts`, `notifications-page.tsx`, `notification-center.tsx`, `es-MX.json`; crear `notifications-page.test.tsx`.

**Produce:** `useSnoozeOneDay()` en `query-hooks.ts`: mutación que recibe el id de la notificación.

- [x] **Pruebas que fallan:** posponer envía `snoozed_until` con formato `YYYY-MM-DD` y fecha de mañana; un 422 muestra un toast de error.
- [x] Implementar el hook con `toCalendarString(addDays(new Date(), 1))` y usarlo en los dos componentes. Marcar como leída también avisa si falla.
- [x] Texto nuevo: `notifications.actionError` = `No pudimos actualizar el aviso. Inténtalo de nuevo.`
- [x] Verificar y confirmar: `fix(notifications): send a calendar date when snoozing`.

## Fase 3: privacidad y red de pruebas

### Tarea 8: ocultar montos en toda la app (H8)

**Archivos:** crear `src/shared/presentation/money-text.tsx` y `money-text.test.tsx`; modificar `financial-components.tsx`, `app-shell.tsx`, `bar-list.tsx`, dashboard, ledger, `account-list.tsx`, `receivables-page.tsx`, los componentes de deudas y los cinco de mensualidades que usan `formatMoney`.

**Produce (cliente):**
- `MoneyText({ amount: string | null, currency?: string, masked?: boolean })`: sustituye a `DebtMoney`.
- `useFormatMoney(): (amount: string, currency?: string) => string`: para textos traducidos y opciones de listas.
- `MaskAmountsToggle`: se mueve aquí.

- [x] **Pruebas que fallan:** con la opción activa, `MoneyText` y `useFormatMoney` devuelven `privacy.masked`; `BarList` no muestra cifras; `InstallmentStatus` parcial no muestra cifras.
- [x] Implementar y reemplazar los usos. Regla: siguen visibles solo los campos que el usuario edita y los toasts de confirmación.
- [x] Poner el botón en la barra superior de `AppShell` y quitarlo de las páginas de deudas.
- [x] Comprobar que `grep -rn "formatMoney(" src --include=*.tsx` solo devuelve `money-text.tsx`, pruebas y toasts.
- [x] Verificar y confirmar: `feat(privacy): apply hidden amounts across the app`.

Límite conocido: la preferencia vive en el navegador, así que el HTML inicial del servidor aún trae las cifras un instante.

### Tarea 9: e2e, CI y cobertura (H12, H13)

**Archivos:** `playwright.config.ts`, `src/mocks/debt-handlers.ts`, `src/shared/presentation/date-field.tsx`, `vitest.config.ts`; crear `.github/workflows/ci.yml`.

- [x] Cambiar `127.0.0.1` por `localhost` en `playwright.config.ts`.
- [x] Simular `GET /monthly-payments/plans` y `GET /accounts` con `[]`. Añadir al final un `http.all('/api/v1/*')` que responda 501: en modo simulado nada debe llegar al backend real.
- [x] En `date-field.tsx:81`, formatear con `Intl.DateTimeFormat('es-MX', { dateStyle: 'long' })` en lugar de `useFormatter`. Quita el aviso de zona horaria sin mover el día a usuarios fuera de México.
- [x] Ejecutar `corepack pnpm e2e`. Esperado: 1 prueba pasa, con el backend encendido y apagado.
- [x] Añadir a la cobertura `safe-destination.ts`, `same-origin.ts` y `src/app/api/v1/**/route.ts`, con el mismo umbral del 90 %.
- [x] Crear el CI con trabajos paralelos: typecheck, lint, pruebas, build y e2e (Node 22, `pnpm install --frozen-lockfile`). Se asume GitHub.
- [x] Confirmar: `test: repair e2e and run every check in CI`.

## Fase 4: endurecimiento y limpieza

### Tarea 10: CSP y proxy (H11, H18)

**Archivos:** `src/proxy.ts`, `src/app/layout.tsx`; crear `src/proxy.test.ts`. Leer antes `node_modules/next/dist/docs/app/guides/content-security-policy.md`.

- [x] **Pruebas que fallan:** `/monthly-payments/new?debt=1` sin sesión redirige a `/login` y `next` conserva la ruta y su query; `/login` con sesión va a `/dashboard`; dos respuestas llevan nonces distintos en `Content-Security-Policy`.
- [x] Añadir `/monthly-payments` a las rutas protegidas y ampliar el `matcher` a todas las páginas, excluyendo `api`, `_next/static`, `_next/image` y `mockServiceWorker.js`.
- [x] Política: `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`. En desarrollo, añadir `'unsafe-eval'` y permitir el websocket de recarga.
- [x] Forzar renderizado dinámico en el layout raíz (`await connection()`); sin eso, login y registro no reciben el nonce.
- [x] Verificar con `build` y `start`: login, resumen y detalle de un préstamo con gráfica, sin errores de CSP en consola.
- [x] Confirmar: `feat(security): add a nonce-based CSP`.

### Tarea 11: carga e historial (H14, H17)

**Archivos:** `debt-detail-page.tsx`, `debts-page.tsx`.

- [x] Cargar `AmortizationChart` con `next/dynamic` y `ssr: false`.
- [x] Verificar tras el build que el chunk con `recharts` no figura en `page_client-reference-manifest.js` de `dashboard` ni de `ledger`.
- [x] En la búsqueda, usar `history: 'replace'` y `limitUrlUpdates: debounce(300)` de `nuqs`. Los demás filtros conservan `push`.
- [x] Prueba: escribir "banco" produce una sola petición con ese filtro y el campo responde al instante.
- [x] Confirmar: `perf(debts): lazy-load charts and debounce search`.

### Tarea 12: limpieza y documentación (H15, H16)

- [x] Repetir la búsqueda de usos antes de borrar cada elemento.
- [x] Quitar `@tanstack/react-table`, `@tanstack/react-virtual`, `class-variance-authority`, `clsx`, `next-themes`, `openapi-fetch`, `zustand` y `@axe-core/playwright`.
- [x] Borrar `usePayDebt`, la cadena `editPayment`/`updatePayment` con su prueba, `ApiErrorBody`, `UserResponse`, `TokenResponse`, las variables `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_STALE_DATA_DAYS` y `LOG_LEVEL` del frontend, y seis textos: `debts.statementReminder`, `debts.paymentReminder`, `debts.monthlyRecurrence`, `debts.monthly_recurrence`, `notifications.unreadCount`, `notifications.readRequestFailed`.
- [x] Sustituir `CalendarDate` por `toCalendarString(new Date())` en `today()`; borrar la clase y sus pruebas, y conservar `YearMonth`.
- [x] Corregir `README.md` y `docs/ARQUITECTURA.md`: deudas, mensualidades, "me deben", ajuste de saldo y cierre de sesión en servidor ya existen.
- [x] Verificar también con `build` y confirmar: `chore: remove unused code and refresh docs`.

> Tareas 4 a 12 implementadas y verificadas el 2026-12-27, **sin commit** (los pasos "confirmar" quedan pendientes). Cambio respecto al plan: el intento de pago y el de saldo a favor se guardan por separado, para que el éxito de uno no borre la clave pendiente del otro.

## Fase 5: trabajo con el backend

`MyWalletsBE` es otro proyecto y tiene cambios sin confirmar: necesita su propio plan. Este frontend espera el siguiente contrato:

1. `POST /auth/change-password` exige `current_password`. Si es incorrecta, responde **422** con `fields: [{ field: 'current_password', … }]`. No usar 401: el cliente cerraría la sesión.
2. Cambiar la contraseña revoca las demás sesiones.
3. Límite de intentos en login y registro, con respuesta 429.
4. `Idempotency-Key` en movimientos, cuentas, ajustes, creación de planes, "me deben" y sus abonos.

### Tarea 13: contraseña actual en el formulario (H2)

**Bloqueada** hasta publicar el punto 1. Deben salir juntos: el backend actual rechaza campos extra.

**Archivos:** `auth-use-cases.ts`, `identity-http-gateway.ts`, `identity/module.ts`, `change-password-form.tsx`; crear `change-password-form.test.tsx`.

**Produce:** `changePassword(currentPassword: string, newPassword: string): Promise<void>`

- [ ] **Pruebas que fallan:** se envían `current_password` y `new_password`; un 422 muestra el mensaje bajo "Contraseña actual" y no cierra la sesión.
- [ ] Implementar el campo con `autoComplete="current-password"`.
- [ ] Verificar y confirmar: `feat(auth): require the current password to change it`.

Cuando exista el punto 4, enviar la clave en esas escrituras con el mismo patrón de la tarea 4.

## Cierre

- [x] Verificación global, `build` y `e2e` en verde.
- [x] Repetir los ataques de H1 y H10 contra la app compilada.
- [ ] Revisión final de la rama completa antes de fusionar.
