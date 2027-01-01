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
- [x] Limitar los registros: 20 por IP cada 15 minutos. Hecho en `audit-fixes-fase-5`, sin commit.
- [x] Evitar duplicados en movimientos, cuentas, ajustes, planes y "me deben". Backend y front hechos, sin commit; requiere la migración 0009 (ya aplicada en la base local): sin ella, esas altas responden 500.
- [x] Front: quitar los tipos que la API ya no acepta ("Ajuste" en movimientos y "Mensualidad" en abonos de deuda).
- [x] Reenviar la IP real del usuario desde el BFF, para que no todos compartan los límites de login y registro. Se activa con `TRUSTED_PROXY_COUNT`.
- [x] **13. Front:** campo "Contraseña actual", probado con una API simulada (`4a1aa13`). Debe publicarse a la vez que el cambio del backend: la versión anterior de la API rechaza el campo nuevo.

## Antes de publicar

No publicar hasta terminar la fase 5. Además, en producción:

- [ ] Definir `SESSION_COOKIE_SECURE=true` y servir por HTTPS.
- [ ] Usar una `JWT_SECRET_KEY` propia y secreta en el backend.
- [ ] Aplicar las migraciones 0008 y 0009 y publicar front y backend juntos.

En AWS, además (`infra/aws.yaml` ya lo configura para un ALB sin CloudFront; pasos en [DESPLIEGUE-AWS.md](DESPLIEGUE-AWS.md)):

- [ ] Front: `TRUSTED_PROXY_COUNT=1` con un ALB, o `2` con CloudFront + ALB. El front solo debe aceptar tráfico del ALB, y el ALB conservar `X-Forwarded-For` en modo `append` (el predeterminado).
- [ ] Con CloudFront, reenviar la cabecera `Host` (política `AllViewer`) y conectar con el ALB por HTTPS; si no, el BFF rechaza todas las escrituras con 403.
- [ ] API: sin acceso público, solo desde el front, y `FORWARDED_ALLOW_IPS` con el rango de la red privada del front (por ejemplo, `10.0.0.0/16`).
- [ ] API: un solo proceso. Los límites se cuentan en memoria; con varios, cada uno lleva su propia cuenta.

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
