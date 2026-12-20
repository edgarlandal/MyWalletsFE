import { http, HttpResponse } from 'msw';
import Decimal from 'decimal.js';
import { addDays, addMonths, format, getDaysInMonth, setDate, subMonths } from 'date-fns';
import { mockDebts, mockNotifications, mockPayments, mockReminderSettings } from './debt-fixtures';
import type { Debt, DebtCycle, DebtPayment } from '@/modules/debts/application/contracts';

/** Mirrors the API: credit cards live under /cards, every other debt under /debts, with the same sub-routes. */
type Base = 'cards' | 'debts';
const BASES: Base[] = ['cards', 'debts'];
const inBase = (base: Base, debt: Debt) => (base === 'cards') === (debt.kind === 'credit_card');

const CREATE_FIELDS = new Set([
  'name', 'kind', 'revolving', 'issuer_name', 'last_four_digits', 'currency', 'credit_limit', 'original_amount', 'current_balance',
  'monthly_payment', 'statement_day', 'due_day', 'next_due_date', 'notes', 'ordinary_rate', 'ordinary_rate_unit', 'ordinary_rate_type',
  'ordinary_rate_valid_from', 'term_months', 'amortization_method',
]);
const UPDATE_FIELDS = new Set([
  'name', 'issuer_name', 'last_four_digits', 'credit_limit', 'original_amount', 'current_balance', 'monthly_payment', 'statement_day',
  'due_day', 'notes', 'ordinary_rate', 'ordinary_rate_unit', 'ordinary_rate_type', 'ordinary_rate_valid_from', 'term_months',
  'amortization_method', 'status', 'expected_version',
]);
const RATE_FIELDS = ['ordinary_rate', 'ordinary_rate_unit', 'ordinary_rate_type', 'ordinary_rate_valid_from'];

const error = (status: number, code: string, message: string) => HttpResponse.json({ code, message, request_id: crypto.randomUUID() }, { status });
const notFound = () => error(404, 'not_found', 'Deuda no encontrada.');
const noContent = () => new HttpResponse(null, { status: 204 });
const hasKey = (request: Request) => (request.headers.get('Idempotency-Key')?.length ?? 0) >= 8;
const today = () => format(new Date(), 'yyyy-MM-dd');

/** Same validation the API applies to create and update bodies (extra fields are rejected). */
function invalidBody(input: Record<string, unknown>, allowed: Set<string>, kind: Debt['kind']): string | null {
  const extra = Object.keys(input).filter((key) => !allowed.has(key));
  if (extra.length) return `Campos no permitidos: ${extra.join(', ')}.`;
  const rate = RATE_FIELDS.filter((key) => input[key] !== undefined);
  if (rate.length && rate.length !== RATE_FIELDS.length) return 'La tasa requiere valor, unidad, tipo y fecha de vigencia.';
  if ((input.statement_day === undefined) !== (input.due_day === undefined)) return 'El día de corte y el día de pago van juntos.';
  if (kind === 'credit_card' && allowed === CREATE_FIELDS && input.credit_limit == null) return 'La tarjeta requiere límite de crédito.';
  if (kind !== 'credit_card' && input.credit_limit != null) return 'Un préstamo no tiene límite de crédito.';
  return null;
}

function withCredit(debt: Debt): Debt {
  if (debt.credit_limit == null) return debt;
  const limit = new Decimal(debt.credit_limit);
  return {
    ...debt, available_credit: limit.minus(debt.current_balance).toFixed(2),
    credit_utilization: limit.isZero() ? null : new Decimal(debt.current_balance).div(limit).toFixed(4),
  };
}

/** The API derives the cycle dates from the card's statement and due days. */
function cycleDates(debt: Debt) {
  const clamp = (date: Date, day: number) => setDate(date, Math.min(day, getDaysInMonth(date)));
  const now = new Date();
  const statementDay = debt.statement_day ?? now.getDate();
  let statement = clamp(now, statementDay);
  if (statement > now) statement = clamp(subMonths(now, 1), statementDay);
  let due = clamp(statement, debt.due_day ?? statementDay);
  if (due <= statement) due = clamp(addMonths(statement, 1), debt.due_day ?? statementDay);
  return { statement_date: format(statement, 'yyyy-MM-dd'), due_date: format(due, 'yyyy-MM-dd') };
}

/** Same totals GET /debts/summary computes: active debts only, upcoming dues within 30 days. */
function debtsSummary() {
  const asOf = today();
  const windowEnd = format(addDays(new Date(), 30), 'yyyy-MM-dd');
  const active = mockDebts.filter((debt) => debt.status === 'active');
  const cards = active.filter((debt) => debt.kind === 'credit_card');
  const loans = active.filter((debt) => debt.kind !== 'credit_card');
  const sum = (values: Array<string | null | undefined>) => values.reduce((total, value) => total.plus(value ?? 0), new Decimal(0));
  const due = active.filter((debt) => debt.next_due_date && debt.next_due_date >= asOf && debt.next_due_date <= windowEnd)
    .sort((a, b) => a.next_due_date!.localeCompare(b.next_due_date!));
  const minimumOf = (debt: Debt) => debt.current_cycle ? Decimal.max(0, new Decimal(debt.current_cycle.minimum_payment ?? 0).minus(debt.current_cycle.total_paid ?? 0)).toFixed(2) : null;
  const upcoming = due.map((debt) => ({
    debt_id: debt.id, name: debt.name, kind: debt.kind, due_date: debt.next_due_date!, days_until_due: debt.days_until_due ?? 0,
    minimum_remaining: debt.kind === 'credit_card' ? minimumOf(debt) : null,
    no_interest_remaining: debt.kind === 'credit_card' ? debt.current_cycle?.remaining_no_interest ?? null : null,
    monthly_payment: debt.kind === 'credit_card' ? null : debt.monthly_payment, cycle_status: debt.current_cycle?.status ?? null,
  }));
  const limit = sum(cards.map((debt) => debt.credit_limit));
  const cardBalance = sum(cards.map((debt) => debt.current_balance));
  const first = upcoming[0];
  return {
    currency: 'MXN', as_of: asOf,
    counts: { cards: cards.length, loans: loans.length, overdue: active.filter((debt) => debt.current_cycle?.status === 'overdue').length, missing_statement: cards.filter((debt) => !debt.current_cycle).length },
    total_balance: sum(active.map((debt) => debt.current_balance)).toFixed(2), credit_balance_total: sum(active.map((debt) => debt.credit_balance)).toFixed(2),
    cards: { total_balance: cardBalance.toFixed(2), total_credit_limit: limit.toFixed(2), available_credit: limit.minus(cardBalance).toFixed(2), utilization: limit.isZero() ? null : cardBalance.div(limit).toFixed(4) },
    loans: { total_balance: sum(loans.map((debt) => debt.current_balance)).toFixed(2), monthly_payment_total: sum(loans.map((debt) => debt.monthly_payment)).toFixed(2) },
    this_period: {
      window_end: windowEnd,
      minimum_remaining_total: sum(upcoming.map((item) => item.minimum_remaining)).toFixed(2),
      no_interest_remaining_total: sum(upcoming.map((item) => item.no_interest_remaining)).toFixed(2),
      loan_payments_total: sum(upcoming.map((item) => item.monthly_payment)).toFixed(2),
    },
    next_due: first ? { debt_id: first.debt_id, name: first.name, kind: first.kind, due_date: first.due_date, days_until_due: first.days_until_due, amount_due: first.no_interest_remaining ?? first.monthly_payment ?? '0.00', minimum_remaining: first.minimum_remaining } : null,
    upcoming: upcoming.slice(0, 5),
  };
}

function handlersFor(base: Base) {
  const root = `/api/v1/${base}`;
  const find = (id: unknown) => mockDebts.find((debt) => debt.id === id && inBase(base, debt));
  const loansOnly = base === 'debts';

  return [
    http.get(root, ({ request }) => {
      const url = new URL(request.url);
      const kind = url.searchParams.get('kind');
      const status = url.searchParams.get('status');
      const limit = Number(url.searchParams.get('limit') ?? 50);
      const offset = Number(url.searchParams.get('offset') ?? 0);
      const filtered = mockDebts.filter((debt) => inBase(base, debt) && (!kind || debt.kind === kind) && (!status || debt.status === status));
      const items = filtered.slice(offset, offset + limit).map(withCredit);
      return HttpResponse.json({ items, next_cursor: offset + limit < filtered.length ? String(offset + limit) : null, total: filtered.length });
    }),
    http.post(root, async ({ request }) => {
      if (!hasKey(request)) return error(422, 'validation_error', 'Falta Idempotency-Key.');
      const input = await request.json() as Record<string, unknown>;
      const kind = (input.kind ?? (loansOnly ? 'personal_loan' : 'credit_card')) as Debt['kind'];
      if ((kind === 'credit_card') === loansOnly) return error(422, 'validation_error', 'El tipo no corresponde a esta colección.');
      const invalid = invalidBody(input, CREATE_FIELDS, kind);
      if (invalid) return error(422, 'validation_error', invalid);
      const str = (key: string) => (input[key] == null ? null : String(input[key]));
      const num = (key: string) => (input[key] == null ? null : Number(input[key]));
      const debt: Debt = withCredit({
        id: crypto.randomUUID(), name: String(input.name), kind, revolving: kind === 'credit_card',
        issuer: { id: null, name: String(input.issuer_name ?? '') }, last_four_digits: str('last_four_digits'),
        currency: 'MXN', credit_limit: str('credit_limit'), original_amount: str('original_amount'), current_balance: String(input.current_balance),
        available_credit: null, credit_utilization: null, credit_balance: '0.00', statement_day: num('statement_day'), due_day: num('due_day'),
        next_statement_date: null, next_due_date: str('next_due_date'), days_until_statement: null, days_until_due: null, current_cycle: null,
        monthly_payment: str('monthly_payment') ?? '0.00', notes: str('notes'),
        status: 'active', balance_origin: 'manual', last_manually_updated_at: new Date().toISOString(), version: 1,
      });
      mockDebts.unshift(debt);
      return HttpResponse.json(debt, { status: 201 });
    }),
    http.get(`${root}/:debtId`, ({ params }) => {
      const debt = find(params.debtId);
      return debt ? HttpResponse.json(withCredit(debt)) : notFound();
    }),
    http.patch(`${root}/:debtId`, async ({ params, request }) => {
      const debt = find(params.debtId);
      if (!debt) return notFound();
      const { expected_version: expected, issuer_name: issuer, ...input } = await request.json() as Record<string, unknown>;
      const invalid = invalidBody({ ...input, ...(expected === undefined ? {} : { expected_version: expected }) }, UPDATE_FIELDS, debt.kind);
      if (invalid) return error(422, 'validation_error', invalid);
      if (expected !== undefined && expected !== debt.version) return error(409, 'version_conflict', 'La deuda cambió mientras la editabas.');
      for (const key of RATE_FIELDS) delete input[key]; // the API keeps rates in its own history, not on the debt response
      Object.assign(debt, input, issuer ? { issuer: { id: debt.issuer?.id ?? null, name: String(issuer) } } : {});
      debt.version += 1;
      return HttpResponse.json(withCredit(debt));
    }),
    http.post(`${root}/:debtId/archive`, ({ params }) => {
      const debt = find(params.debtId);
      if (!debt) return notFound();
      debt.status = 'archived'; debt.version += 1;
      return noContent();
    }),
    http.get(`${root}/:debtId/cycles`, ({ params }) => {
      const cycle = find(params.debtId)?.current_cycle;
      return HttpResponse.json({ items: cycle ? [cycle] : [] });
    }),
    http.get(`${root}/:debtId/cycles/current`, ({ params }) => {
      const debt = find(params.debtId);
      if (!debt) return notFound();
      if (!debt.current_cycle) debt.current_cycle = { id: crypto.randomUUID(), statement_date: null, due_date: null, statement_balance: null, minimum_payment: null, no_interest_payment: null, total_paid: null, remaining_no_interest: null, overpaid_amount: null, status: 'upcoming' };
      return HttpResponse.json(debt.current_cycle);
    }),
    http.put(`${root}/:debtId/cycles/:cycleId/statement`, async ({ params, request }) => {
      const debt = find(params.debtId);
      if (!debt || loansOnly) return notFound();
      const input = await request.json() as Record<string, string>;
      const invalid = invalidBody(input, new Set(['statement_balance', 'minimum_payment', 'no_interest_payment']), debt.kind);
      if (invalid) return error(422, 'validation_error', invalid);
      const cycle: DebtCycle = {
        id: String(params.cycleId), ...cycleDates(debt),
        statement_balance: input.statement_balance ?? null, minimum_payment: input.minimum_payment ?? null,
        no_interest_payment: input.no_interest_payment ?? null, total_paid: '0.00',
        remaining_no_interest: input.no_interest_payment ?? null, overpaid_amount: '0.00', status: 'open_to_pay',
      };
      debt.current_cycle = cycle;
      return HttpResponse.json(cycle);
    }),
    http.get(`${root}/:debtId/payments`, ({ params }) => HttpResponse.json({ items: mockPayments.filter((item) => item.debt_id === params.debtId) })),
    http.post(`${root}/:debtId/payments`, async ({ params, request }) => {
      const debt = find(params.debtId);
      if (!debt) return notFound();
      if (!hasKey(request)) return error(422, 'validation_error', 'Falta Idempotency-Key.');
      const input = await request.json() as Record<string, string | null>;
      const amount = new Decimal(input.amount ?? '0');
      const cycle = debt.current_cycle;
      const outstanding = cycle?.remaining_no_interest ? new Decimal(cycle.remaining_no_interest) : new Decimal(debt.current_balance);
      const overpayment = Decimal.max(amount.minus(outstanding), 0);
      const payment: DebtPayment = { id: crypto.randomUUID(), debt_id: debt.id, cycle_id: cycle?.id ?? null, amount: amount.toFixed(2), paid_on: input.paid_on ?? '', source_account_id: input.source_account_id ?? null, kind: input.kind as DebtPayment['kind'], status: 'active', overpayment_amount: overpayment.toFixed(2), note: input.note ?? null, created_at: new Date().toISOString() };
      mockPayments.unshift(payment);
      debt.current_balance = Decimal.max(new Decimal(debt.current_balance).minus(amount), 0).toFixed(2);
      debt.credit_balance = overpayment.toFixed(2);
      if (cycle) {
        cycle.total_paid = new Decimal(cycle.total_paid ?? '0').plus(amount).toFixed(2);
        cycle.remaining_no_interest = Decimal.max(new Decimal(cycle.no_interest_payment ?? '0').minus(new Decimal(cycle.total_paid)), 0).toFixed(2);
        cycle.overpaid_amount = overpayment.toFixed(2);
        cycle.status = overpayment.gt(0) ? 'overpaid' : new Decimal(cycle.remaining_no_interest).isZero() ? 'paid' : 'partially_paid';
      }
      if (overpayment.gt(0)) mockNotifications.unshift({ id: crypto.randomUUID(), type: 'overpayment_detected', debt_id: debt.id, cycle_id: cycle?.id ?? null, title: 'Saldo a favor de prueba', message: 'El pago simulado superó el saldo pendiente.', due_date: null, status: 'pending', snoozed_until: null, created_at: new Date().toISOString() });
      return HttpResponse.json(payment, { status: 201 });
    }),
    http.patch(`${root}/:debtId/payments/:paymentId`, async ({ params, request }) => {
      const payment = mockPayments.find((item) => item.id === params.paymentId && item.debt_id === params.debtId);
      if (!payment) return error(404, 'not_found', 'Pago no encontrado.');
      Object.assign(payment, await request.json());
      return HttpResponse.json(payment);
    }),
    http.post(`${root}/:debtId/payments/:paymentId/void`, async ({ params, request }) => {
      const payment = mockPayments.find((item) => item.id === params.paymentId && item.debt_id === params.debtId);
      if (!payment) return error(404, 'not_found', 'Pago no encontrado.');
      const { reason } = await request.json() as { reason?: string };
      if (!reason || reason.length > 240) return error(422, 'validation_error', 'El motivo debe tener entre 1 y 240 caracteres.');
      payment.status = 'voided';
      return noContent();
    }),
    http.post(`${root}/:debtId/credit-balance/apply`, ({ params, request }) => {
      const debt = find(params.debtId);
      if (!debt) return notFound();
      if (!hasKey(request) || !new URL(request.url).searchParams.get('cycle_id')) return error(422, 'validation_error', 'Faltan cycle_id o Idempotency-Key.');
      debt.credit_balance = '0.00';
      return HttpResponse.json(debt.current_cycle);
    }),
    http.get(`${root}/:debtId/payment-calendar`, ({ params }) => {
      const debt = find(params.debtId);
      if (!debt) return notFound();
      return HttpResponse.json({ statement_date: debt.next_statement_date, due_date: debt.next_due_date, days_until_statement: debt.days_until_statement, days_until_due: debt.days_until_due });
    }),
    ...(loansOnly ? [
      http.get(`${root}/:debtId/amortization`, ({ params }) => (find(params.debtId)
        ? HttpResponse.json({ items: [], missing: ['ordinary_rate', 'term_months'], assumptions: [] })
        : notFound())),
    ] : []),
    http.get(`${root}/:debtId/reminder-settings`, () => HttpResponse.json(mockReminderSettings)),
    http.put(`${root}/:debtId/reminder-settings`, async ({ request }) => {
      Object.assign(mockReminderSettings, await request.json());
      return HttpResponse.json(mockReminderSettings);
    }),
  ];
}

export const debtHandlers = [
  // Before /debts/:debtId, like the API, so 'summary' is not read as an id.
  http.get('/api/v1/debts/summary', () => HttpResponse.json(debtsSummary())),
  ...BASES.flatMap(handlersFor),
  http.get('/api/v1/notifications', () => HttpResponse.json({ items: mockNotifications })),
  http.post('/api/v1/notifications/:notificationId/read', ({ params }) => {
    const notification = mockNotifications.find((item) => item.id === params.notificationId);
    if (!notification) return error(404, 'not_found', 'Notificación no encontrada.');
    notification.status = 'read';
    return noContent();
  }),
  http.post('/api/v1/notifications/:notificationId/snooze', async ({ params, request }) => {
    const notification = mockNotifications.find((item) => item.id === params.notificationId);
    if (!notification) return error(404, 'not_found', 'Notificación no encontrada.');
    const body = await request.json() as { snoozed_until?: string };
    if (!body.snoozed_until || !/^\d{4}-\d{2}-\d{2}$/.test(body.snoozed_until) || body.snoozed_until <= today()) return error(422, 'validation_error', 'La fecha para posponer debe ser posterior a hoy.');
    notification.snoozed_until = body.snoozed_until;
    return noContent();
  }),
];
