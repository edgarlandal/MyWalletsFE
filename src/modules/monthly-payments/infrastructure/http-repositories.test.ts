import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { AppError } from '@/shared/domain/errors';
import { Money } from '@/shared/domain/money';
import { Rate } from '@/shared/domain/rate';
import { debtHandlers } from '@/mocks/debt-handlers';
import { monthlyPaymentsHandlers } from '@/mocks/monthly-payments-handlers';
import { resetMonthlyPaymentsMocks } from '@/mocks/monthly-payments-state';
import type { PlanInput } from '../domain/entities/plan';
import { HttpAccountOptionsReader } from './http-account-options.reader';
import { HttpManualChargeRepository, HttpMonthRepository, HttpPaymentRepository, HttpPlanRepository } from './http-monthly-payments.repository';

const server = setupServer(...debtHandlers, ...monthlyPaymentsHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetMonthlyPaymentsMocks('2026-12-14'));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const CARD = 'd1000000-0000-4000-8000-000000000001';
const LOAN = 'd1000000-0000-4000-8000-000000000002';
const plans = new HttpPlanRepository();
const months = new HttpMonthRepository();
const payments = new HttpPaymentRepository();
const charges = new HttpManualChargeRepository();
const accounts = new HttpAccountOptionsReader();

const msi: PlanInput = {
  debt_id: CARD, concept: 'Compra ficticia', purchase_date: '2026-12-05', purchase_amount: Money.from('1200.00'),
  down_payment: Money.from('0.00'), plan_type: 'no_interest', installments: 3, first_due_date: '2027-01-15',
  deferral_months: 0, deferral_interest_policy: null, interest: null, notes: null,
};
const withInterest: PlanInput = {
  ...msi, purchase_amount: Money.from('1000.00'), plan_type: 'with_interest', installments: 12,
  interest: { rate: Rate.fromPercentString('36.00'), unit: 'annual', rate_type: 'nominal', method: 'french', vat_rate: null },
};

async function caught(promise: Promise<unknown>): Promise<AppError> {
  try { await promise; } catch (error) { if (error instanceof AppError) return error; throw error; }
  throw new Error('expected an AppError');
}

const account = async (id: string) => (await accounts.list()).find((entry) => entry.id === id);

describe('AccountOptionsReader over GET /cards and GET /debts', () => {
  it('maps only the account fields the selector needs, as Money', async () => {
    const card = await account(CARD);
    expect(card?.name).toBe('Tarjeta de prueba');
    expect(card?.credit_total?.toString()).toBe('12000.00');
    expect(card?.total_debt.toString()).toBe('3200.00');
    expect(card?.monthly_payment.toString()).toBe('1000.00');
    expect(card?.available_credit?.toString()).toBe('8800.00');
    expect((await account(LOAN))?.available_credit).toBeNull();
    expect((await account(LOAN))?.credit_total).toBeNull();
  });

  it('follows next_cursor (the next offset) until every page of each collection is read', async () => {
    const seen: Array<string | null> = [];
    const page = (base: string) => ({ request }: { request: Request }) => {
      const offset = new URL(request.url).searchParams.get('offset');
      seen.push(`${base}:${offset}`);
      const item = { id: `${base}-${offset ?? 0}`, name: 'Cuenta', currency: 'MXN', credit_limit: null, current_balance: '0.00', monthly_payment: '0.00', available_credit: null, version: 1 };
      return HttpResponse.json({ items: [item], next_cursor: offset ? null : '100', total: 2 });
    };
    server.use(http.get('/api/v1/cards', page('cards')), http.get('/api/v1/debts', page('debts')));
    expect((await accounts.list()).map((entry) => entry.id)).toEqual(['cards-0', 'cards-100', 'debts-0', 'debts-100']);
    expect(seen.sort()).toEqual(['cards:100', 'cards:null', 'debts:100', 'debts:null']);
  });
});

describe('monthly view and projection', () => {
  it('returns the month grouped by account with whole-account figures', async () => {
    const view = await months.month('2026-12');
    expect(view.totals.total.toString()).toBe('2500.00');
    const card = view.by_account.find((group) => group.debt_id === CARD);
    expect(card?.total_debt.toString()).toBe('3200.00');
    expect(card?.assigned_pending.toString()).toBe('2000.00');
    expect(card?.unassigned.toString()).toBe('1200.00');
    expect(card?.items[0]).toMatchObject({ installment_number: 2, installments_total: 3, plan_type: 'no_interest' });
  });

  it('filters by account and changes month', async () => {
    const loanOnly = await months.month('2026-12', LOAN);
    expect(loanOnly.by_account.map((group) => group.debt_id)).toEqual([LOAN]);
    const november = await months.month('2026-11');
    expect(november.totals.paid.toString()).toBe('1000.00');
    expect(november.by_account[0]?.items[0]?.status).toBe('paid');
    expect((await months.month('2027-06')).by_account).toEqual([]);
  });

  it('returns the projection window and upcoming items', async () => {
    const projection = await months.summary('2026-12', '2027-02');
    expect(projection.months.map((month) => [month.month, month.total.toString()])).toEqual([['2026-12', '2500.00'], ['2027-01', '1000.00'], ['2027-02', '0.00']]);
    expect((await months.upcoming(30)).map((item) => item.due_date)).toEqual(['2026-12-15', '2026-12-15']);
    expect((await months.upcoming(32)).map((item) => item.due_date)).toEqual(['2026-12-15', '2026-12-15', '2027-01-15']);
  });
});

describe('installment plans', () => {
  it('previews without persisting and reports the estimated account impact', async () => {
    const preview = await plans.preview(msi);
    expect(preview.monthly_payment.toString()).toBe('400.00');
    expect(preview.total_interest.toString()).toBe('0.00');
    expect(preview.account_adjustment.total_debt_after.toString()).toBe('4400.00');
    expect(preview.account_adjustment.monthly_payment_after.toString()).toBe('1400.00');
    expect(preview.can_apply).toBe(true);
    expect((await plans.list({})).total).toBe(1);
  });

  it('keeps the last installment cents as the API returns them', async () => {
    const preview = await plans.preview({ ...msi, purchase_amount: Money.from('1000.00') });
    expect(preview.installments_schedule.map((row) => row.total_amount.toString())).toEqual(['333.33', '333.33', '333.34']);
  });

  it('supports a single-installment plan', async () => {
    const preview = await plans.preview({ ...msi, installments: 1 });
    expect(preview.installments_schedule).toHaveLength(1);
    expect(preview.installments_schedule[0]?.remaining_balance.toString()).toBe('0.00');
  });

  it('previews a plan with interest and exposes its assumptions', async () => {
    const preview = await plans.preview(withInterest);
    expect(preview.assumptions.monthly_rate?.toPercentString(2)).toBe('3.00');
    expect(preview.installments_schedule[0]?.interest.toString()).toBe('30.00');
    expect(preview.total_interest.amount.gt(0)).toBe(true);
  });

  it('returns can_apply false with every blocking reason when credit is exceeded', async () => {
    const preview = await plans.preview({ ...msi, purchase_amount: Money.from('9000.00') });
    expect(preview.can_apply).toBe(false);
    expect(preview.blocking_reasons).toEqual([{ code: 'credit_limit_exceeded', message: 'La compra excede tu crédito disponible (MXN 8,800.00).' }]);
    const error = await caught(plans.create({ ...msi, purchase_amount: Money.from('9000.00') }, 'attempt-x'));
    expect(error).toMatchObject({ status: 422, code: 'credit_limit_exceeded' });
  });

  it('blocks an account with no available credit', async () => {
    await plans.create({ ...msi, purchase_amount: Money.from('8800.00'), installments: 10 }, 'fill-up');
    expect((await account(CARD))?.available_credit?.toString()).toBe('0.00');
    expect((await plans.preview({ ...msi, purchase_amount: Money.from('0.01') })).can_apply).toBe(false);
  });

  it('creates once per idempotency key and refreshes the account', async () => {
    const first = await plans.create(msi, 'attempt-1');
    const retry = await plans.create(msi, 'attempt-1');
    expect(retry.id).toBe(first.id);
    expect(first.account_adjustment.total_debt_after.toString()).toBe('4400.00');
    expect((await account(CARD))?.total_debt.toString()).toBe('4400.00');
    expect((await account(CARD))?.monthly_payment.toString()).toBe('1400.00');
    const installments = await plans.installments(first.id);
    expect(installments.map((row) => row.due_month)).toEqual(['2027-01', '2027-02', '2027-03']);
  });

  it('maps a nested 422 field error and the request id', async () => {
    const error = await caught(plans.preview({ ...withInterest, interest: { ...withInterest.interest!, rate: Rate.fromPercentString('0') } }));
    expect(error.kind).toBe('validation');
    expect(error.code).toBe('validation_error');
    expect(error.fields).toEqual([{ field: 'interest.rate', message: 'La tasa debe ser mayor a cero.' }]);
    expect(error.requestId).toMatch(/^mock-/);
  });

  it('maps 404 account_not_found and 429 on preview', async () => {
    expect(await caught(plans.preview({ ...msi, debt_id: 'missing' }))).toMatchObject({ kind: 'notFound', code: 'account_not_found' });
    server.use(http.post('/api/v1/installment-plans/preview', () => HttpResponse.json({ code: 'rate_limited', message: 'Demasiadas solicitudes.' }, { status: 429 })));
    expect(await caught(plans.preview(msi))).toMatchObject({ kind: 'rateLimited', status: 429 });
  });

  it('propagates an aborted preview as AbortError, not as a network error', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(plans.preview(msi, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('cancels and settles with the real account adjustment; rejects a stale version with 409', async () => {
    const plan = await plans.create(msi, 'attempt-2');
    expect(await caught(plans.cancel(plan.id, plan.version + 5))).toMatchObject({ kind: 'conflict', status: 409 });
    const cancelled = await plans.cancel(plan.id, plan.version);
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.account_adjustment.total_debt_after.toString()).toBe('3200.00');
    expect(cancelled.account_adjustment.monthly_payment_after.toString()).toBe('1000.00');
    expect((await plans.installments(plan.id)).every((row) => row.status === 'voided')).toBe(true);
    expect((await plans.list({ status: 'cancelled' })).items.map((entry) => entry.id)).toEqual([plan.id]);

    const seeded = (await plans.list({ status: 'active', debt_id: CARD })).items[0]!;
    const settled = await plans.settle(seeded.id, seeded.version);
    expect(settled.status).toBe('settled');
    expect(settled.account_adjustment.total_debt_after.toString()).toBe('1200.00');
  });

  it('edits a plan and returns 409 on a stale version', async () => {
    const plan = (await plans.list({})).items[0]!;
    const edited = await plans.update(plan.id, { concept: 'Compra renombrada', version: plan.version });
    expect(edited.concept).toBe('Compra renombrada');
    expect(await caught(plans.update(plan.id, { concept: 'Otra', version: plan.version }))).toMatchObject({ status: 409 });
    expect((await plans.get(plan.id)).version).toBe(plan.version + 1);
  });
});

describe('manual charges', () => {
  it('creates a manual charge without changing the account', async () => {
    const item = await charges.create({ debt_id: CARD, concept: 'Cargo ficticio', amount: Money.from('200.00'), due_date: '2026-12-20', notes: null }, 'charge-1');
    expect(item).toMatchObject({ source_type: 'manual', plan_type: null, plan_id: null });
    expect((await account(CARD))?.total_debt.toString()).toBe('3200.00');
    const edited = await charges.update(item.id, { amount: Money.from('150.00'), version: item.version });
    expect(edited.total_amount.toString()).toBe('150.00');
    expect((await charges.void(item.id)).status).toBe('voided');
  });

  it('is rejected with assigned_exceeds_debt and the remaining amount', async () => {
    const error = await caught(charges.create({ debt_id: CARD, concept: 'Cargo ficticio', amount: Money.from('1200.01'), due_date: '2026-12-20', notes: null }, 'charge-2'));
    expect(error).toMatchObject({ status: 422, code: 'assigned_exceeds_debt', message: 'El cargo excede lo que queda por asignar de la cuenta (MXN 1,200.00).' });
  });
});

describe('payments', () => {
  it('registers a partial then full payment, lowering total debt only', async () => {
    const item = (await months.month('2026-12', CARD)).by_account[0]!.items[0]!;
    const partial = await payments.register(item.id, { amount: Money.from('400.00'), paid_on: '2026-12-14', note: null }, 'pay-1');
    expect(partial.account_adjustment.total_debt_after.toString()).toBe('2800.00');
    expect(partial.account_adjustment.monthly_payment_after.toString()).toBe('1000.00');
    expect((await months.month('2026-12', CARD)).by_account[0]!.items[0]!.status).toBe('partially_paid');

    const rest = await payments.register(item.id, { amount: Money.from('600.00'), paid_on: '2026-12-14', note: null }, 'pay-2');
    expect(rest.overpaid_amount.toString()).toBe('0.00');
    expect((await months.month('2026-12', CARD)).by_account[0]!.items[0]!.status).toBe('paid');
    expect((await account(CARD))?.total_debt.toString()).toBe('2200.00');
  });

  it('reports overpayment and voids a payment restoring the debt', async () => {
    const item = (await months.month('2026-12', LOAN)).by_account[0]!.items[0]!;
    const over = await payments.register(item.id, { amount: Money.from('1500.01'), paid_on: '2026-12-14', note: null }, 'pay-3');
    expect(over.overpaid_amount.toString()).toBe('0.01');
    expect((await months.month('2026-12', LOAN)).by_account[0]!.items[0]!.status).toBe('overpaid');
    const voided = await payments.void(item.id, over.id);
    expect(voided.status).toBe('voided');
    expect(voided.account_adjustment.total_debt_after.toString()).toBe('9000.00');
    const after = (await months.month('2026-12', LOAN)).by_account[0]!.items[0]!;
    expect(after.status).toBe('pending');
    expect(after.payments.map((entry) => entry.status)).toEqual(['voided']);
  });

  it('sends the Idempotency-Key header', async () => {
    let header: string | null = null;
    server.use(http.post('/api/v1/monthly-payments/items/:itemId/payments', ({ request }) => {
      header = request.headers.get('Idempotency-Key');
      return HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
    }));
    await caught(payments.register('item', { amount: Money.from('1.00'), paid_on: '2026-12-14', note: null }, 'pay-key'));
    expect(header).toBe('pay-key');
  });
});
