# MyWallets Frontend

Interfaz web para el libro de finanzas personales MyWallets. Usa Next.js App Router y TypeScript estricto; el navegador consume el backend solo mediante el BFF del mismo origen.

## Requisitos

- Node.js 22 o compatible con la versión de Next fijada en `pnpm-lock.yaml`.
- Corepack, para instalar las dependencias con la versión fijada de pnpm.
- API de `../MyWalletsBE` en marcha; se levanta desde ese proyecto.

## Desarrollo local

```powershell
corepack pnpm install
Copy-Item .env.example .env.local
npm run dev
```

El frontend queda en `http://localhost:3000` y la API esperada en `http://localhost:8000`. En producción, define `SESSION_COOKIE_SECURE=true` y sirve la aplicación por HTTPS.

## Flujos disponibles

- Registro e inicio de sesión; el access token se almacena en cookie `HttpOnly` y las solicitudes pasan por el BFF.
- Resumen financiero, consulta, creación y edición de cuentas (nombre, tipo, tasa y estado), registro manual de movimientos y consulta del libro.
- Ajustes de saldo y simulaciones por cuenta están disponibles en la API pero aún necesitan su flujo visual.

El backend actual no tiene verificación de correo, refresh token, recuperación de contraseña, idempotencia ni cierre de sesiones en el servidor. El cierre local elimina la cookie del navegador. La sesión termina al expirar el access token y entonces se solicita iniciar sesión de nuevo.

## Comandos

```powershell
npm run dev
npm run build
npm run lint
npm run typecheck
npm run api:generate
```

`api:generate` requiere que el backend esté disponible en `http://localhost:8000/openapi.json`. Para apuntar a otro origen, establece la variable `API_OPENAPI_URL` antes de ejecutar el comando. El esquema generado se guarda en `src/shared/infrastructure/api-types/schema.d.ts` y no debe editarse manualmente.

## Estructura

- `src/app`: rutas y composición Next.js; `api` implementa el BFF.
- `src/modules`: módulos de identidad y finanzas organizados por responsabilidad.
- `src/shared/domain`: tipos y operaciones puras compartidas.
- `src/shared/infrastructure`: configuración, transporte HTTP y acceso server-side.
- `src/shared/presentation`: shell y proveedores de UI.
- `docs/ARQUITECTURA.md`: decisiones, ventajas, costos, estado real y evolución propuesta.

## Privacidad financiera

No se guardan tokens en almacenamiento web ni se envían a JavaScript del navegador. El backend calcula los datos financieros; la interfaz presenta las estimaciones como estimadas y no registra valores financieros en consola. El valor `SESSION_COOKIE_SECURE=false` solo sirve para desarrollo local; usa HTTPS y `true` en producción.
