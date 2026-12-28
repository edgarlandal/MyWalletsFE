# Estado de la auditoría

Actualizado: 2026-12-27 · Rama: `fix/auditoria-2026-12` (subida a GitHub, sin fusionar)

**Para seguir:** terminar la fase 5 en `MyWalletsBE` (rama `audit-fixes-fase-5`).
El detalle técnico de cada tarea está en el [plan](superpowers/plans/2026-12-27-correcciones-auditoria.md).

## Resumen

| Fase | Estado | Tareas |
|---|---|---|
| 0. Preparación | ✅ Hecha | 0 |
| 1. Seguridad | ✅ Hecha | 1, 2, 3 |
| 2. Dinero y datos | ✅ Hecha | 4, 5, 6, 7 |
| 3. Privacidad y pruebas | ✅ Hecha | 8, 9 |
| 4. Endurecimiento y limpieza | ✅ Hecha | 10, 11, 12 |
| 5. Backend | 🔶 En curso; plan en `MyWalletsBE/docs/PLAN_AUDITORIA.md` | 13 |

## Hecho

- [x] **0. Preparación:** rama creada y trabajo anterior guardado (`b6ce9cb`).
- [x] **1. Login:** ya no puede redirigir a un sitio externo (`1eb4834`).
- [x] **2. BFF:** rechaza rutas fuera de `/api/v1` y corta la espera a los 15 segundos (`1eb4834`).
- [x] **3. Docker:** eliminado del front; la API y la base se levantan desde `MyWalletsBE` (`2c70a4c`).

- [x] **4. Pagos duplicados:** reintentar un pago de deuda, o aplicar saldo a favor, reutiliza la misma clave aunque se cierre el diálogo. Se pierde al recargar o salir de la página.
- [x] **5. Errores de carga:** cada sección muestra su fallo con "Reintentar"; no se pueden editar recordatorios que no cargaron.
- [x] **6. Editar préstamos:** el plazo ya no es obligatorio, un pago mensual mayor que el saldo no bloquea el resto y se pueden borrar las notas.
- [x] **7. Posponer avisos:** funciona en la página y en la campana, y avisa si falla.
- [x] **8. Ocultar montos:** botón en la barra superior para toda la app, incluidos los montos dentro de los avisos.
- [x] **9. Pruebas:** e2e reparada, cobertura ampliada al BFF y al login, y CI en `.github/workflows/ci.yml` (aún no se ha ejecutado en GitHub).
- [x] **10. CSP y proxy:** CSP con nonce y `/monthly-payments` protegida.
- [x] **11. Rendimiento:** las gráficas se cargan solo en el detalle de préstamos; la búsqueda espera a que se termine de escribir y no llena el historial.
- [x] **12. Limpieza:** 8 dependencias y código sin uso eliminados; documentación al día.

Última verificación (2026-12-27): 105 pruebas, tipos, lint, build y e2e correctos, la e2e también sin API. En la versión compilada, sin errores de CSP y con los ataques de las tareas 1 y 2 rechazados.

## Falta

### Fase 5: backend (`MyWalletsBE`)

- [x] Exigir la contraseña actual para cambiarla y cerrar las demás sesiones. Hecho en `audit-fixes-fase-5`, sin commit; requiere la migración 0008.
- [x] Limitar los intentos de login (`d574c8c`).
- [ ] Limitar los intentos de registro. No está en el plan del backend.
- [ ] Evitar duplicados en movimientos, cuentas, ajustes, planes y "me deben". No está en el plan del backend; después, enviar la clave desde el front.
- [x] Front: quitar los tipos que la API ya no acepta ("Ajuste" en movimientos y "Mensualidad" en abonos de deuda).
- [ ] Al publicar tras un proxy, reenviar la IP real del usuario desde el BFF y definir `FORWARDED_ALLOW_IPS`: hoy todos comparten el límite de login.
- [x] **13. Front:** campo "Contraseña actual", probado con una API simulada, sin commit. Debe publicarse a la vez que el cambio del backend: la versión anterior de la API rechaza el campo nuevo.

## Antes de publicar

No publicar hasta terminar la fase 5. Además, en producción:

- [ ] Definir `SESSION_COOKIE_SECURE=true` y servir por HTTPS.
- [ ] Usar una `JWT_SECRET_KEY` propia y secreta en el backend.

## Cómo retomar

1. Levantar la API desde `MyWalletsBE`.
2. En `MyWalletsFE`:

```powershell
git switch fix/auditoria-2026-12
git pull
corepack pnpm install
npm run dev
```

3. Pedirle a Claude: *"Lee `docs/ESTADO-AUDITORIA.md` y sigue con la fase 5"*.

Al terminar cada tarea, marcarla aquí y en el plan.
