# Arquitectura de MyWallets Frontend

## Propósito y alcance actual

El frontend implementa un MVP conectado al backend existente, que es la fuente de verdad para autenticación y datos financieros. La web incluye registro/inicio de sesión, resumen, lectura y alta de cuentas, alta de movimientos y libro paginado por el límite disponible del endpoint. La sesión se conserva en cookie `HttpOnly` de corta duración.

El backend actual implementa solo access JWT bearer. No tiene refresh rotatorio, revocación de sesiones ni recuperación/verificación de correo. Por eso, la interfaz elimina la cookie al cerrar sesión y vuelve a pedir login al expirar el token. Las funciones de tarjetas, préstamos, presupuestos, metas, recordatorios, CSV e integraciones no están activas: no existen todavía sus endpoints.

## Dirección de dependencias

```text
Next routes / layouts
        ↓ componen
Presentation → Application → Domain
                    ↑             ↑
              Infrastructure ─────┘

Browser → Next BFF (/api/v1/*) → FastAPI → PostgreSQL
```

- **Domain:** valores y reglas puras, como `Money`; no depende de React, Next ni HTTP.
- **Application:** puertos de lectura/escritura, DTOs y casos de uso por módulo. Los contratos de respuestas disponibles se ubican en `modules/finance/application/contracts.ts`.
- **Infrastructure:** API BFF, transporte del cliente, acceso server-side, configuración validada y mapeo de errores.
- **Presentation:** páginas, componentes, formularios, estados de carga/error y composición visual.
- **App Router:** resuelve rutas y monta layouts; no contiene reglas contables.

La estructura se mantiene deliberadamente pequeña hasta que existan varias implementaciones de los puertos. No se crea una abstracción vacía por endpoint.

## Seguridad de sesión y transporte

1. El formulario envía credenciales al route handler del mismo origen.
2. El BFF las reenvía a FastAPI y convierte `access_token` en cookie `HttpOnly`, `SameSite=Lax`, con duración corta y `Secure` configurable.
3. Para endpoints autenticados, el BFF lee la cookie en servidor y envía `Authorization: Bearer` a la API. El token nunca se expone al código de navegador.
4. Las mutaciones verifican el origen del navegador. Los errores 401 limpian la cookie.
5. `X-Request-ID` se mantiene o se genera en el borde BFF, se reenvía a la API y se devuelve para dar referencia en errores 5xx.

En producción se requiere TLS y `SESSION_COOKIE_SECURE=true`. La validación de origen protege las mutaciones del BFF; se debe conservar junto a cualquier cambio en cookies o rutas de sesión. Hay cabeceras de seguridad base; antes del despliegue falta definir y validar una CSP estricta compatible con el nonce de scripts de Next.js. No se habilita logging de request/response con cuerpos financieros.

## Datos y reglas financieras

- Los importes viajan como cadenas decimales. `Money` valida dos decimales y `decimal.js` se usa para convertir la tasa porcentual de entrada a fracción decimal.
- La edición usa `PATCH /accounts/{account_id}` y envía nombre, tipo de producto, tasa y estado. No envía saldo: ese dato se cambia con el flujo de conciliación separado.
- La interfaz no estima intereses ni deriva saldos. Presenta lo que responde la API y marca el rendimiento como estimado.
- Toda cifra presenta MXN explícitamente. Los movimientos muestran categoría/tipo y la UI advierte que ajustes no equivalen a gasto/ingreso.
- El backend hoy devuelve un resumen, una lista simple de cuentas y movimientos con límite/offset; no expone agrupación ni cursor. El libro actual muestra hasta 50 registros y necesita paginación interactiva para cubrir volúmenes mayores.
- El tipo de tasa que expone la API es nominal o efectiva. Los contratos extendidos de tasas, vigencias, topes e impuestos quedan pendientes.

## Aplicación de SOLID y Clean Code

- **Responsabilidad única:** rutas Next componen; formularios capturan; cliente HTTP transporta; `Money` valida; server API agrega credenciales para renderizado autenticado.
- **Abierto/cerrado:** el shell deriva navegación de una lista de rutas, y el tipo de cuenta se manda como dato dinámico; no hay catálogo rígido de instituciones.
- **Sustitución:** las páginas consumen funciones con respuestas tipadas y no dependen de modelos SQLAlchemy.
- **Interfaces pequeñas:** se agregan contratos según los agregados reales; aún no hay un `FinanceRepository` monolítico.
- **Inversión:** presentación llama al cliente/funciones de aplicación, nunca construye URL de FastAPI ni conoce tokens.
- **Clean Code:** nombres del código en inglés, textos de interfaz en español, errores visibles, validación inmediata de formato y estados vacíos con una acción clara.

## Decisiones de interfaz

La paleta verde oscura y salvia toma referencias de registros contables y dinero físico sin recurrir a dashboards genéricos de tarjetas con degradados. El color de estimación es ámbar y se acompaña de texto explícito para no depender solo del color. Las métricas están agrupadas por prioridad y el libro privilegia filas tabulares. En pantallas estrechas la navegación se desplaza horizontalmente y las columnas de contenido pasan a una sola columna.

La interfaz actual usa componentes accesibles propios sobre HTML semántico; la instalación incluye Tailwind y librerías solicitadas que se irán incorporando según se implementen componentes. shadcn/ui, Storybook, tema oscuro, `next-intl`, filtros persistidos en URL y navegación de teclado del libro todavía no están desarrollados.

## Ventajas

- **Misma origen para el navegador y el BFF:** evita exponer bearer tokens a JavaScript y simplifica CORS.
- **Acoplamiento a contratos existentes:** se conecta con los endpoints que el backend sí ofrece, sin simular características ausentes.
- **Presentación y reglas separadas:** la precisión contable queda bajo control del backend y los formatos monetarios no se calculan con `number` para operaciones.
- **Server Components para lecturas iniciales:** resumen/cuentas/libro se cargan desde servidor y no exponen credenciales.
- **Despliegue reproducible:** Docker Compose levanta web, API y PostgreSQL desde los repositorios hermanos.
- **Base modular:** los límites por identidad/finanzas y los contratos facilitan ampliar cada capacidad de forma independiente.

## Costos y contras

- **BFF adicional:** toda llamada pasa por Next, que agrega latencia, trabajo de operación y un punto de fallo.
- **Sin refresh de backend:** la sesión se interrumpe al expirar el JWT; el logout solo revoca la cookie local, no un token emitido.
- **Contrato sin verificación automática:** los tipos actuales se generaron desde el OpenAPI del backend. El CI aún no comprueba que el archivo esté actualizado; los cambios de API pueden causar deriva hasta automatizar esa comparación.
- **Libro limitado a 50 filas:** no hay controles de página/filtros todavía y la API no devuelve totales.
- **Alcance parcial del MVP de producto:** no hay gestión de cuentas avanzada, ajuste visual de saldo, tasas/rendimiento, tarjetas, deudas ni dashboard analítico completo.
- **Gasto de dependencias:** TanStack Query, Recharts, tabla virtual y otras librerías aumentan el bundle aunque algunas aún no se usan. Añadirlas por módulo y medir antes de desplegar.
- **Rutas y formularios inicialmente acoplados al contrato actual:** cambios del API deben reflejarse en tipos generados y mappers para evitar deriva.

## Roadmap implementable

### Prioridad 1: robustecer integración

- Añadir en CI la comprobación de que los tipos generados desde `openapi.json` estén actualizados; mapear errores y respuestas por módulo.
- Añadir paginación `offset/limit`, filtros por fecha/categoría y estado de URL al libro.
- Agregar idempotencia cuando el backend la soporte; hasta entonces no reintentar escrituras automáticamente.
- Implementar timeout, manejo uniforme de errores y observabilidad con request ID sin datos sensibles.

### Prioridad 2: completar cuentas y rendimientos

- Formulario de ajuste/conciliación con nota y origen del dato.
- Vista de tasa, consulta de estimación por periodo, supuestos y última actualización.
- Historial de tasa/saldo y snapshots cuando los exponga el backend.

### Prioridad 3: completar seguridad de identidad

- Coordinar con backend refresh rotatorio y revocable, recuperación de contraseña, verificación de correo y cierre de todas las sesiones.
- Añadir protección contra CSRF explícita si se amplía la política de origen, políticas de headers/CSP y rate limiting de autenticación en API.
- Configurar duración de cookie desde un contrato/claim de expiración en vez de asumir 15 minutos.

### Prioridad 4: ampliar dominio por capacidad

- Construir catálogos/productos dinámicos, tarjetas, pagos, deudas y presupuestos cuando los módulos y endpoints backend estén listos.
- Añadir reglas de no doble conteo y comparaciones estimado/abonado con pruebas de reglas de presentación.
- Añadir metas, recordatorios, análisis y exportación/importación CSV detrás de capacidades API verificables.

### Calidad y experiencia

- Añadir Vitest, Testing Library, MSW y Playwright con fixtures ficticios; cubrir dominio financiero y sesión.
- Completar WCAG 2.2 AA, tema oscuro, `next-intl`, virtualización para grandes libros, Storybook y CI.
- Aplicar ESLint/prettier y reglas automáticas de importación entre módulos una vez estabilizada la estructura.
- Evaluar PWA e integraciones Open Finance solo después de cubrir el flujo manual y consentimiento.

## Criterio para extraer módulos/servicios

Mantener Next BFF y FastAPI como aplicaciones separadas dentro de la solución mientras el volumen y equipos sean manejables. No mover cálculos al navegador ni fragmentar servicios por anticipado. Si el BFF requiere escala distinta, mantener las rutas y cookies como frontera explícita; si cambia el backend, preservar DTOs y contratos generados.
