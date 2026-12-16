import { describe, expect, it } from 'vitest';
import { Money } from '@/shared/domain/money';
import type { AccountOption } from '../../domain/entities/account';
import type { ManualChargeInput, PaymentInput } from '../../domain/entities/month';
import type { PlanInput } from '../../domain/entities/plan';
import { InvalidMonthlyPaymentInputError } from '../../domain/errors';
import { YearMonth } from '../../domain/value-objects/year-month';
import type { AccountOptionsReader, ManualChargeWriter, MonthReader, PaymentWriter, PlanReader, PlanWriter } from '../ports';
import * as cases from '.';

/** In-memory fake that records every call; returns are opaque because use cases only delegate them. */
function fake<T extends object>() {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  const port = new Proxy({}, {
    get: (_, method: string) => async (...args: unknown[]) => {
      calls.push({ method, args });
      return { method };
    },
  }) as T;
  return { port, calls };
}

const plan: PlanInput = {
  debt_id: 'debt-1', concept: 'Compra ficticia', purchase_date: '2026-12-05', purchase_amount: Money.from('1200.00'),
  down_payment: Money.from('0.00'), plan_type: 'no_interest', installments: 3, first_due_date: '2027-01-15',
  deferral_months: 0, deferral_interest_policy: null, interest: null, notes: null,
};
const payment: PaymentInput = { amount: Money.from('100.00'), paid_on: '2026-12-14', note: null };
const charge: ManualChargeInput = { debt_id: 'debt-1', concept: 'Cargo ficticio', amount: Money.from('50.00'), due_date: '2026-12-20', notes: null };

describe('plan use cases', () => {
  it('normalises the request before previewing and forwards the abort signal', async () => {
    const writer = fake<PlanWriter>();
    const signal = new AbortController().signal;
    await cases.previewPlan(writer.port, { ...plan, deferral_months: 2 }, signal);
    expect(writer.calls[0]).toEqual({ method: 'preview', args: [{ ...plan, deferral_months: 0 }, signal] });
  });

  it('creates with the idempotency key and refuses an empty key or a non-positive amount', async () => {
    const writer = fake<PlanWriter>();
    await cases.createPlan(writer.port, plan, 'attempt-1');
    expect(writer.calls[0]?.args[1]).toBe('attempt-1');
    expect(() => cases.createPlan(writer.port, plan, ' ')).toThrow(new InvalidMonthlyPaymentInputError('idempotency_key_required'));
    expect(() => cases.createPlan(writer.port, { ...plan, purchase_amount: Money.from('0.00') }, 'k'))
      .toThrow(new InvalidMonthlyPaymentInputError('amount_not_positive'));
    expect(() => cases.previewPlan(writer.port, { ...plan, purchase_amount: Money.from('-1.00') }))
      .toThrow(new InvalidMonthlyPaymentInputError('amount_not_positive'));
    expect(writer.calls).toHaveLength(1);
  });

  it('delegates edit, cancel, settle and reads with their identifiers', async () => {
    const writer = fake<PlanWriter>();
    const reader = fake<PlanReader>();
    await cases.updatePlan(writer.port, 'plan-1', { concept: 'Nuevo', version: 2 });
    await cases.cancelPlan(writer.port, 'plan-1', 3);
    await cases.settlePlan(writer.port, 'plan-1', 4);
    await cases.listPlans(reader.port, { status: 'active' });
    await cases.getPlan(reader.port, 'plan-1');
    await cases.getPlanInstallments(reader.port, 'plan-1');
    expect(writer.calls).toEqual([
      { method: 'update', args: ['plan-1', { concept: 'Nuevo', version: 2 }] },
      { method: 'cancel', args: ['plan-1', 3] },
      { method: 'settle', args: ['plan-1', 4] },
    ]);
    expect(reader.calls.map((call) => call.method)).toEqual(['list', 'get', 'installments']);
  });
});

describe('month use cases', () => {
  it('requests a month as YYYY-MM with the optional account filter', async () => {
    const reader = fake<MonthReader>();
    await cases.getMonth(reader.port, YearMonth.parse('2026-12'), 'debt-1');
    await cases.getMonth(reader.port, YearMonth.parse('2026-12'));
    expect(reader.calls).toEqual([
      { method: 'month', args: ['2026-12', 'debt-1'] },
      { method: 'month', args: ['2026-12', undefined] },
    ]);
  });

  it('turns a projection length into an inclusive from/to window', async () => {
    const reader = fake<MonthReader>();
    await cases.getProjection(reader.port, YearMonth.parse('2026-12'), 3);
    await cases.getProjection(reader.port, YearMonth.parse('2026-12'), 12);
    expect(reader.calls.map((call) => call.args)).toEqual([['2026-12', '2027-02'], ['2026-12', '2027-11']]);
  });

  it('defaults upcoming to 30 days', async () => {
    const reader = fake<MonthReader>();
    await cases.getUpcoming(reader.port);
    await cases.getUpcoming(reader.port, 7);
    expect(reader.calls.map((call) => call.args)).toEqual([[30], [7]]);
  });
});

describe('payment and manual charge use cases', () => {
  it('registers payments with an idempotency key and a positive amount only', async () => {
    const writer = fake<PaymentWriter>();
    await cases.registerPayment(writer.port, 'item-1', payment, 'attempt-1');
    await cases.voidPayment(writer.port, 'item-1', 'payment-1');
    expect(writer.calls).toEqual([
      { method: 'register', args: ['item-1', payment, 'attempt-1'] },
      { method: 'void', args: ['item-1', 'payment-1'] },
    ]);
    expect(() => cases.registerPayment(writer.port, 'item-1', { ...payment, amount: Money.from('0.00') }, 'k')).toThrow(InvalidMonthlyPaymentInputError);
    expect(() => cases.registerPayment(writer.port, 'item-1', payment, '')).toThrow(InvalidMonthlyPaymentInputError);
  });

  it('creates, edits and voids manual charges (never deletes)', async () => {
    const writer = fake<ManualChargeWriter>();
    await cases.createManualCharge(writer.port, charge, 'attempt-2');
    await cases.updateManualCharge(writer.port, 'charge-1', { concept: 'Otro', version: 1 });
    await cases.updateManualCharge(writer.port, 'charge-1', { amount: Money.from('10.00'), version: 2 });
    await cases.voidManualCharge(writer.port, 'charge-1');
    expect(writer.calls.map((call) => call.method)).toEqual(['create', 'update', 'update', 'void']);
    expect(() => cases.createManualCharge(writer.port, { ...charge, amount: Money.from('0.00') }, 'k')).toThrow(InvalidMonthlyPaymentInputError);
    expect(() => cases.createManualCharge(writer.port, charge, '')).toThrow(InvalidMonthlyPaymentInputError);
    expect(() => cases.updateManualCharge(writer.port, 'charge-1', { amount: Money.from('0.00'), version: 3 })).toThrow(InvalidMonthlyPaymentInputError);
  });

  it('lists account options through the read-only port', async () => {
    const accounts: AccountOption[] = [{
      id: 'debt-1', name: 'Cuenta ficticia', currency: 'MXN', credit_total: Money.from('100.00'), total_debt: Money.from('10.00'),
      monthly_payment: Money.from('1.00'), available_credit: Money.from('90.00'), version: 1,
    }];
    const reader: AccountOptionsReader = { list: async () => accounts };
    await expect(cases.listAccountOptions(reader)).resolves.toBe(accounts);
  });
});
