# MyWallets Frontend

Interfaz web para el libro de finanzas personales MyWallets. Usa Next.js App Router y TypeScript estricto; el navegador consume el backend solo mediante el BFF del mismo origen.

## Requisitos

- Node.js 22 o compatible con la versión de Next fijada en `pnpm-lock.yaml`.
- Corepack y Docker Desktop si se desea levantar la plataforma completa.
- API hermana en `../MyWalletsBE` para ejecutar Docker Compose desde este proyecto.

## Desarrollo local

```powershell
corepack pnpm install
Copy-Item .env.example .env.local
corepack pnpm dev
```

El frontend queda en `http://localhost:3000` y la API esperada en `http://localhost:8000`. Puedes levantar la aplicación completa desde esta carpeta con `docker compose up --build`; el compose crea servicios `web`, `api` y PostgreSQL. Define `JWT_SECRET_KEY` y `POSTGRES_PASSWORD` en el entorno para un entorno que no sea local.

## Flujos disponibles

- Registro e inicio de sesión; el access token se almacena en cookie `HttpOnly` y las solicitudes pasan por el BFF.
- Resumen financiero, consulta, creación y edición de cuentas (nombre, tipo, tasa y estado), registro manual de movimientos y consulta del libro.
- Ajustes de saldo y simulaciones por cuenta están disponibles en la API pero aún necesitan su flujo visual.

El backend actual no tiene verificación de correo, refresh token, recuperación de contraseña, idempotencia ni cierre de sesiones en el servidor. El cierre local elimina la cookie del navegador. La sesión termina al expirar el access token y entonces se solicita iniciar sesión de nuevo.

## Comandos

```powershell
corepack pnpm dev
corepack pnpm build
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm api:generate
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
