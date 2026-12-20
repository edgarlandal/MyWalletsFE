# Prompt para el backend: resumen de deudas (`GET /api/v1/debts/summary`)

> Copia todo lo que está debajo de la línea y pásalo a la sesión del backend (MyWalletsBE).

---

# Agregar un endpoint de resumen de deudas

El front va a mostrar un resumen de deudas en dos lugares: arriba de la lista de "Tarjetas y deudas" (`/debts`) y como tarjetas en el dashboard. Hoy no hay un endpoint para eso: `GET /dashboard/summary` solo trae `cash_balance`, `account_count` y `estimated_daily_yield`. Si el front suma la lista (`GET /cards` + `GET /debts`), los totales salen mal en cuanto hay más de 100 deudas por tipo o hay filtros aplicados.

Agrega un endpoint que calcule el resumen en el servidor. Reutiliza los servicios, repositorios y reglas de ciclos que ya existen en `src/app/modules/liabilities` (no dupliques el cálculo de `available_credit`, `credit_utilization`, `remaining_no_interest`, etc.). Si algo de este contrato choca con el modelo actual, avísame antes de inventar.

## Endpoint

`GET /api/v1/debts/summary` (protegido, `Authorization: Bearer <token>`, sin body ni parámetros).

- **Declara la ruta antes de `GET /debts/{debt_id}`.** Si va después, `summary` se interpreta como un `debt_id` y responde 422.
- Solo cuenta deudas del usuario autenticado con `status = "active"`. Las archivadas no entran en ningún total.
- Incluye tarjetas (`kind = "credit_card"`) y préstamos (todos los demás `kind`).
- **No es paginado**: siempre devuelve el resumen completo.
- `currency` es siempre `"MXN"` (hoy no hay otras monedas).

## Respuesta 200

```json
{
  "currency": "MXN",
  "as_of": "2026-12-17",
  "counts": { "cards": 2, "loans": 1, "overdue": 1, "missing_statement": 1 },
  "total_balance": "23450.00",
  "credit_balance_total": "0.00",
  "cards": {
    "total_balance": "8200.00",
    "total_credit_limit": "32000.00",
    "available_credit": "23800.00",
    "utilization": "0.2563"
  },
  "loans": {
    "total_balance": "15250.00",
    "monthly_payment_total": "2100.00"
  },
  "this_period": {
    "window_end": "2027-01-16",
    "minimum_remaining_total": "650.00",
    "no_interest_remaining_total": "5100.00",
    "loan_payments_total": "2100.00"
  },
  "next_due": {
    "debt_id": "uuid",
    "name": "Tarjeta Oro",
    "kind": "credit_card",
    "due_date": "2026-12-30",
    "days_until_due": 13,
    "amount_due": "2500.00",
    "minimum_remaining": "300.00"
  },
  "upcoming": [
    {
      "debt_id": "uuid",
      "name": "Tarjeta Oro",
      "kind": "credit_card",
      "due_date": "2026-12-30",
      "days_until_due": 13,
      "minimum_remaining": "300.00",
      "no_interest_remaining": "2500.00",
      "monthly_payment": null,
      "cycle_status": "partially_paid"
    }
  ]
}
```

## Reglas de cada campo

- **Montos:** string decimal con exactamente 2 decimales (`"0.00"`, nunca `null` en totales). **Tasas o proporciones:** string decimal de 0 a 1 con hasta 4 decimales.
- `as_of`: la fecha de hoy en `America/Mexico_City` (`YYYY-MM-DD`). Es la base de `days_until_due` y de `window_end`.
- `counts.cards` / `counts.loans`: deudas activas de cada tipo.
- `counts.overdue`: deudas cuyo ciclo actual está en `overdue`.
- `counts.missing_statement`: tarjetas activas sin estado de cuenta capturado en el ciclo actual. **Es necesario**: con él, el front puede avisar "Faltan estados de cuenta, el total para no generar intereses puede estar incompleto" en vez de mostrar un total falso.
- `total_balance`: suma de `current_balance` de todas las deudas activas.
- `credit_balance_total`: suma de `credit_balance` (saldo a favor). No lo restes de `total_balance`.
- `cards.total_credit_limit` y `cards.available_credit`: sumas sobre las tarjetas activas.
- `cards.utilization`: `cards.total_balance / cards.total_credit_limit`. Es `null` si no hay tarjetas o si el límite total es 0.
- `loans.monthly_payment_total`: suma de `monthly_payment` de los préstamos activos.
- `this_period`: lo que vence de `as_of` a `window_end`, donde `window_end = as_of + 30 días`.
  - `minimum_remaining_total`: por cada tarjeta con `due_date` en la ventana, `max(minimum_payment - total_paid, 0)`. Una tarjeta sin estado de cuenta suma 0 y cuenta en `counts.missing_statement`.
  - `no_interest_remaining_total`: suma de `remaining_no_interest` de esas mismas tarjetas.
  - `loan_payments_total`: suma de `monthly_payment` de los préstamos cuyo `next_due_date` cae en la ventana.
  - Las deudas vencidas (`overdue`) también entran, aunque su fecha sea anterior a `as_of`.
- `next_due`: la deuda activa con la fecha de pago más cercana, contando las vencidas primero. Es `null` si no hay ninguna con fecha.
  - `amount_due`: en tarjetas, `remaining_no_interest` o, si es `null`, el mínimo restante; en préstamos, `monthly_payment`.
  - `days_until_due`: puede ser negativo si ya venció.
- `upcoming`: hasta 5 deudas ordenadas por `due_date` ascendente (las vencidas primero), con los mismos criterios que `this_period`.
  - En préstamos, `minimum_remaining` y `no_interest_remaining` van en `null` y `monthly_payment` lleva el monto.
  - `cycle_status` usa los mismos valores que `current_cycle.status`.
  - Una deuda sin `due_date` no aparece.

## Sin deudas

Con 0 deudas activas responde **200** (no 404):

- todos los totales en `"0.00"` y los conteos en 0;
- `cards.utilization` y `next_due` en `null`;
- `upcoming` como `[]`.

## Errores

Usa el formato de errores de siempre (`code`, `message`, `fields`, `request_id`).

- **401:** sin sesión o con el token expirado o revocado.
- No hay 422 posibles, porque el endpoint no recibe parámetros.

## Pruebas que necesito

1. Con 0 deudas: la respuesta vacía que se describe arriba.
2. Una tarjeta con estado de cuenta, una tarjeta sin estado de cuenta y un préstamo:
   - los totales cuadran;
   - `counts.missing_statement = 1`;
   - la tarjeta sin estado suma 0 en `this_period`.
3. Una deuda archivada no aparece en ningún total.
4. Una tarjeta vencida:
   - `counts.overdue = 1`;
   - aparece primero en `upcoming` y como `next_due`, con `days_until_due` negativo.
5. `utilization` es `null` si no hay tarjetas.
6. Otro usuario no ve las deudas del primero.
7. La ruta `/debts/summary` no choca con `/debts/{debt_id}`.

Cuando termines, dime si cambiaste algún nombre de campo o alguna regla. El front va a tipar la respuesta con `openapi-typescript` (`pnpm api:generate`).
