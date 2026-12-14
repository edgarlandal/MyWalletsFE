import { http, HttpResponse } from 'msw';
import Decimal from 'decimal.js';
import { mockDebts, mockNotifications, mockPayments, mockPlans, mockReminderSettings } from './debt-fixtures';
import type { DebtCycle, DebtNotification, DebtPayment } from '@/modules/debts/application/contracts';

const pageSize = 10;
const paginate = <T,>(items: T[], cursor: string | null) => {
  const start = cursor === 'next' ? pageSize : 0;
  const slice = items.slice(start, start + pageSize);
  return { items: slice, next_cursor: start + pageSize < items.length ? 'next' : null, total: items.length };
};

export const debtHandlers = [
  http.get('/api/v1/debts', ({ request }) => {
    const url = new URL(request.url);
    const kind = url.searchParams.get('kind');
    const status = url.searchParams.get('status');
    const name = url.searchParams.get('search')?.toLocaleLowerCase('es-MX');
    const filtered = mockDebts.filter((debt) => (!kind || debt.kind === kind) && (!status || debt.status === status)
      && (!name || `${debt.name} ${debt.issuer?.name ?? ''}`.toLocaleLowerCase('es-MX').includes(name)));
    return HttpResponse.json(paginate(filtered, url.searchParams.get('cursor')));
  }),
  http.post('/api/v1/debts', async ({ request }) => {
    const input = await request.json() as Record<string, unknown>;
    const debt = {
      id: crypto.randomUUID(), name: String(input.name), kind: input.kind, revolving: input.revolving,
      issuer: { id: null, name: String(input.issuer_name) }, last_four_digits: input.last_four_digits ?? null,
      currency: String(input.currency ?? 'MXN'), credit_limit: input.credit_limit ?? null, original_amount: input.original_amount ?? null,
      current_balance: String(input.current_balance), available_credit: input.credit_limit ? new Decimal(String(input.credit_limit)).minus(String(input.current_balance)).toFixed(2) : null,
      credit_utilization: input.credit_limit ? new Decimal(String(input.current_balance)).div(String(input.credit_limit)).toFixed(4) : null,
      credit_balance: '0.00', statement_day: input.statement_day ?? null, due_day: input.due_day ?? null,
      next_statement_date: null, next_due_date: null, days_until_statement: null, days_until_due: null, current_cycle: null,
      status: 'active', balance_origin: 'manual', last_manually_updated_at: new Date().toISOString(), version: 1,
    };
    mockDebts.unshift(debt as (typeof mockDebts)[number]);
    return HttpResponse.json(debt, { status: 201 });
  }),
  http.get('/api/v1/debts/:debtId', ({ params }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    return debt ? HttpResponse.json(debt) : HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
  }),
  http.patch('/api/v1/debts/:debtId', async ({ params, request }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    if (!debt) return HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
    const input = await request.json() as Record<string, unknown>;
    Object.assign(debt, input, input.issuer_name ? { issuer: { id: debt.issuer?.id ?? null, name: input.issuer_name } } : {});
    debt.version += 1;
    return HttpResponse.json(debt);
  }),
  http.post('/api/v1/debts/:debtId/archive', ({ params }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    if (!debt) return HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
    debt.status = 'archived'; debt.version += 1;
    return HttpResponse.json(debt);
  }),
  http.get('/api/v1/debts/:debtId/cycles', ({ params }) => {
    const cycle = mockDebts.find((item) => item.id === params.debtId)?.current_cycle;
    return HttpResponse.json({ items: cycle ? [cycle] : [], next_cursor: null, total: cycle ? 1 : 0 });
  }),
  http.get('/api/v1/debts/:debtId/cycles/current', ({ params }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    if (!debt) return HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
    if (!debt.current_cycle) debt.current_cycle = { id: crypto.randomUUID(), statement_date: null, due_date: null, statement_balance: null, minimum_payment: null, no_interest_payment: null, total_paid: null, remaining_no_interest: null, overpaid_amount: null, status: 'upcoming' };
    return HttpResponse.json(debt.current_cycle);
  }),
  http.put('/api/v1/debts/:debtId/cycles/:cycleId/statement', async ({ params, request }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    if (!debt) return HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
    const input = await request.json() as Record<string, string>;
    const cycle: DebtCycle = {
      id: String(params.cycleId),
      statement_date: input.statement_date ?? null,
      due_date: input.due_date ?? null,
      statement_balance: input.statement_balance ?? null,
      minimum_payment: input.minimum_payment ?? null,
      no_interest_payment: input.no_interest_payment ?? null,
      total_paid: '0.00',
      remaining_no_interest: input.no_interest_payment ?? null,
      overpaid_amount: '0.00',
      status: 'open_to_pay',
    };
    debt.current_cycle = cycle;
    return HttpResponse.json(cycle);
  }),
  http.get('/api/v1/debts/:debtId/payments', ({ params }) => HttpResponse.json(paginate(mockPayments.filter((item) => item.debt_id === params.debtId), null))),
  http.post('/api/v1/debts/:debtId/payments', async ({ params, request }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    if (!debt) return HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
    if (!request.headers.get('Idempotency-Key')) return HttpResponse.json({ code: 'validation_error', message: 'Falta Idempotency-Key.', request_id: crypto.randomUUID() }, { status: 422 });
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
  http.patch('/api/v1/debts/:debtId/payments/:paymentId', async ({ params, request }) => {
    const payment = mockPayments.find((item) => item.id === params.paymentId && item.debt_id === params.debtId);
    if (!payment) return HttpResponse.json({ code: 'not_found', message: 'Pago no encontrado.' }, { status: 404 });
    Object.assign(payment, await request.json());
    return HttpResponse.json(payment);
  }),
  http.post('/api/v1/debts/:debtId/payments/:paymentId/void', ({ params }) => {
    const payment = mockPayments.find((item) => item.id === params.paymentId && item.debt_id === params.debtId);
    if (!payment) return HttpResponse.json({ code: 'not_found', message: 'Pago no encontrado.' }, { status: 404 });
    payment.status = 'voided';
    return HttpResponse.json(payment);
  }),
  http.post('/api/v1/debts/:debtId/credit-balance/apply', ({ params }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    if (!debt) return HttpResponse.json({ code: 'not_found', message: 'Deuda no encontrada.' }, { status: 404 });
    debt.credit_balance = '0.00';
    return HttpResponse.json(debt);
  }),
  http.get('/api/v1/debts/:debtId/payment-calendar', ({ params }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    return HttpResponse.json(debt?.next_due_date ? [{ debt_id: debt.id, debt_name: debt.name, type: 'payment', date: debt.next_due_date, amount: debt.current_cycle?.minimum_payment ?? null, status: debt.current_cycle?.status ?? null }] : []);
  }),
  http.get('/api/v1/debts/:debtId/amortization', ({ params }) => {
    const debt = mockDebts.find((item) => item.id === params.debtId);
    return HttpResponse.json({ items: [], missing_inputs: debt?.revolving ? ['Este producto es revolvente.'] : ['El backend no devolvió condiciones suficientes para proyectar.'], assumptions: {} });
  }),
  http.get('/api/v1/debts/:debtId/installment-plans', ({ params }) => HttpResponse.json(mockPlans.filter((plan) => plan.debt_id === params.debtId))),
  http.post('/api/v1/debts/:debtId/installment-plans', async ({ params, request }) => {
    if (!request.headers.get('Idempotency-Key')) return HttpResponse.json({ code: 'validation_error', message: 'Falta Idempotency-Key.' }, { status: 422 });
    const input = await request.json() as Record<string, unknown>;
    const plan = { ...input, id: crypto.randomUUID(), debt_id: String(params.debtId), remaining_balance: String(input.original_amount), status: 'active' };
    mockPlans.unshift(plan as (typeof mockPlans)[number]);
    return HttpResponse.json(plan, { status: 201 });
  }),
  http.get('/api/v1/debts/:debtId/reminder-settings', () => HttpResponse.json(mockReminderSettings)),
  http.put('/api/v1/debts/:debtId/reminder-settings', async ({ request }) => {
    Object.assign(mockReminderSettings, await request.json());
    return HttpResponse.json(mockReminderSettings);
  }),
  http.get('/api/v1/notifications', ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const type = url.searchParams.get('type');
    const filtered = mockNotifications.filter((item) => (!status || item.status === status) && (!type || item.type === type));
    return HttpResponse.json(paginate(filtered, url.searchParams.get('cursor')));
  }),
  http.post('/api/v1/notifications/:notificationId/read', ({ params }) => {
    const notification = mockNotifications.find((item) => item.id === params.notificationId);
    if (!notification) return HttpResponse.json({ code: 'not_found', message: 'Notificación no encontrada.' }, { status: 404 });
    notification.status = 'read';
    return HttpResponse.json(notification satisfies DebtNotification);
  }),
  http.post('/api/v1/notifications/:notificationId/snooze', async ({ params, request }) => {
    const notification = mockNotifications.find((item) => item.id === params.notificationId);
    if (!notification) return HttpResponse.json({ code: 'not_found', message: 'Notificación no encontrada.' }, { status: 404 });
    const body = await request.json() as { snoozed_until?: string };
    notification.snoozed_until = body.snoozed_until ?? null;
    return HttpResponse.json(notification);
  }),
];
