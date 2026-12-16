import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { debtHandlers } from '@/mocks/debt-handlers';
import { AppError } from '@/shared/domain/errors';
import { DebtHttpRepository } from './debt-http-repository';

// The mock handlers enforce the API's rules (routes per kind, extra fields rejected, 204s), so these tests pin the contract.
const server = setupServer(...debtHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const CARD = 'd1000000-0000-4000-8000-000000000001';
const LOAN = 'd1000000-0000-4000-8000-000000000002';
const rate = { ordinary_rate: '0.36', ordinary_rate_unit: 'annual', ordinary_rate_type: 'nominal', ordinary_rate_valid_from: '2026-12-14' } as const;

describe('DebtHttpRepository against the cards/debts API', () => {
  it('lists cards and loans together and filters by kind', async () => {
    const repository = new DebtHttpRepository();
    expect((await repository.list({})).items.map((debt) => debt.id).sort()).toEqual([CARD, LOAN]);
    expect((await repository.list({ kind: 'personal_loan' })).items.map((debt) => debt.id)).toEqual([LOAN]);
  });

  it('creates a card under /cards and a loan under /debts with the API field names', async () => {
    const repository = new DebtHttpRepository();
    const card = await repository.create({
      name: 'Tarjeta nueva', kind: 'credit_card', revolving: true, issuer_name: 'Emisor', currency: 'MXN', current_balance: '0.00',
      credit_limit: '1000.00', statement_day: 10, due_day: 30, monthly_payment: '0.00', ...rate,
    }, 'attempt-card-1');
    const loan = await repository.create({
      name: 'Préstamo nuevo', kind: 'personal_loan', revolving: false, issuer_name: 'Acreedor', currency: 'MXN', current_balance: '500.00',
      original_amount: '500.00', monthly_payment: '50.00', term_months: 10, next_due_date: '2027-01-15', ...rate,
    }, 'attempt-loan-1');
    expect(card).toMatchObject({ kind: 'credit_card', credit_limit: '1000.00', available_credit: '1000.00' });
    expect(loan).toMatchObject({ kind: 'personal_loan', credit_limit: null, next_due_date: '2027-01-15', monthly_payment: '50.00' });
  });

  it('drops fields the update endpoint rejects and sends expected_version', async () => {
    const repository = new DebtHttpRepository();
    const before = await repository.get(CARD);
    const updated = await repository.update(CARD, { name: 'Tarjeta editada', kind: 'credit_card', currency: 'MXN', revolving: true, expected_version: before.version });
    expect(updated).toMatchObject({ name: 'Tarjeta editada', version: before.version + 1 });
    await expect(repository.update(CARD, { name: 'Otra', expected_version: before.version })).rejects.toBeInstanceOf(AppError);
  });

  it('maps reminder settings to and from the API offsets', async () => {
    const repository = new DebtHttpRepository();
    const saved = await repository.updateReminderSettings(CARD, { statement_reminder_enabled: false, payment_reminder_enabled: true, days_before: [3, 1], high_utilization_threshold: '0.9' });
    expect(saved).toEqual({ statement_reminder_enabled: false, payment_reminder_enabled: true, days_before: [3, 1], high_utilization_threshold: '0.9' });
  });

  it('keeps card-only and loan-only resources to their kind without calling the API', async () => {
    const repository = new DebtHttpRepository();
    expect(await repository.installmentPlans(LOAN)).toEqual([]);
    expect(await repository.amortization(CARD)).toEqual({ items: [], missing: [], assumptions: [] });
    expect((await repository.amortization(LOAN)).missing.length).toBeGreaterThan(0);
  });

  it('accepts the 204 responses of void, archive, read and snooze', async () => {
    const repository = new DebtHttpRepository();
    const [payment] = (await repository.payments(CARD)).items;
    await expect(repository.voidPayment(CARD, payment?.id ?? '', 'Capturado por error')).resolves.toBeUndefined();
    await expect(repository.markNotificationRead('n1000000-0000-4000-8000-000000000001')).resolves.toBeUndefined();
    await expect(repository.snoozeNotification('n1000000-0000-4000-8000-000000000002', '2999-01-01')).resolves.toBeUndefined();
    await expect(repository.archive(LOAN)).resolves.toBeUndefined();
  });
});
