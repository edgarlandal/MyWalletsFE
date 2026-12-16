import { describe, expect, it } from 'vitest';
import { Money } from '@/shared/domain/money';
import { Rate } from '@/shared/domain/rate';
import type { MonthlyItemDto, PlanPreviewDto } from '../application/dto/api-contract';
import type { PlanInput } from '../domain/entities/plan';
import * as map from './mappers';

const adjustment = {
  debt_id: 'debt-1', account_name: 'Cuenta ficticia', credit_total: '50000.00',
  total_debt_before: '10000.00', total_debt_after: '24466.53', monthly_payment_before: '2000.00', monthly_payment_after: '3205.55',
  available_credit_after: '25533.47',
};

const preview: PlanPreviewDto = {
  debt_id: 'debt-1', account_name: 'Cuenta ficticia', concept: 'Compra ficticia', plan_type: 'with_interest',
  financed_amount: '12000.00', installments: 12, monthly_payment: '1205.55', total_interest: '2466.53', total_vat: '0.00', total_to_pay: '14466.53',
  assumptions: { method: 'french', monthly_rate: '0.030000', rounding: 'ROUND_HALF_UP', deferral_interest_policy: null, vat_applied: false, disclaimer: 'Estimación' },
  installments_schedule: [{ number: 1, due_date: '2027-01-15', due_month: '2027-01', principal: '845.55', interest: '360.00', vat: '0.00', total_amount: '1205.55', remaining_balance: '11154.45' }],
  account_adjustment: adjustment, can_apply: true, blocking_reasons: [],
};

describe('API → domain mappers', () => {
  it('keeps API amounts exactly as sent (no re-rounding) inside Money', () => {
    const result = map.toPlanPreview(preview);
    expect(result.total_to_pay.toString()).toBe('14466.53');
    expect(result.installments_schedule[0]?.principal.toString()).toBe('845.55');
    expect(result.account_adjustment.total_debt_after.toString()).toBe('24466.53');
    expect(result.account_adjustment.monthly_payment_after.toString()).toBe('3205.55');
  });

  it('reads assumptions.monthly_rate as a fraction', () => {
    expect(map.toPlanPreview(preview).assumptions.monthly_rate?.toPercentString(2)).toBe('3.00');
    const noRate = map.toPlanPreview({ ...preview, assumptions: { ...preview.assumptions, monthly_rate: null } });
    expect(noRate.assumptions.monthly_rate).toBeNull();
  });

  it('reads plan interest rates as percentages', () => {
    const plan = map.toPlan({
      ...preview, id: 'plan-1', status: 'active', version: 1, remaining_installments: 12, purchase_date: '2026-12-05',
      purchase_amount: '12000.00', down_payment: '0.00', first_due_date: '2027-01-15', deferral_months: 0, deferral_interest_policy: null,
      interest: { rate: '36.00', unit: 'annual', rate_type: 'nominal', method: 'french', vat_rate: '16.00' }, notes: null,
    });
    expect(plan.interest?.rate.toApiString()).toBe('0.36');
    expect(plan.interest?.vat_rate?.toPercentString(2)).toBe('16.00');
    expect(plan.purchase_amount.toString()).toBe('12000.00');
  });

  it('maps items, defaulting a missing payments list', () => {
    const item: MonthlyItemDto = {
      id: 'item-1', source_type: 'manual', plan_id: null, installment_number: null, installments_total: null,
      debt_id: 'debt-1', account_name: 'Cuenta ficticia', concept: '<b>texto libre</b>', plan_type: null, due_month: '2026-12', due_date: '2026-12-15',
      principal: '0.01', interest: '0.00', vat: '0.00', total_amount: '0.01', paid_amount: '0.00', overpaid_amount: '0.00', paid_on: null, status: 'pending', version: 1,
    };
    const result = map.toMonthlyItem(item);
    expect(result.payments).toEqual([]);
    expect(result.total_amount.toString()).toBe('0.01');
    expect(result.concept).toBe('<b>texto libre</b>');
    expect(map.toMonthlyItem({ ...item, payments: [{ id: 'p', amount: '0.01', paid_on: '2026-12-14', status: 'active' }] }).payments[0]?.amount.toString()).toBe('0.01');
  });

  it('accepts an account without available credit', () => {
    const account = map.toAccountOption({ id: 'a', name: 'Cuenta', currency: 'MXN', credit_limit: null, current_balance: '0.00', monthly_payment: '0.00', available_credit: null, version: 1 });
    expect(account.available_credit).toBeNull();
  });

  it('fails loudly on a malformed decimal instead of guessing', () => {
    expect(() => map.toAccountAdjustment({ ...adjustment, total_debt_after: '1.234' })).toThrow();
  });
});

const input: PlanInput = {
  debt_id: 'debt-1', concept: 'Compra ficticia', purchase_date: '2026-12-05', purchase_amount: Money.from('12000.00'),
  down_payment: Money.from('0.00'), plan_type: 'with_interest', installments: 12, first_due_date: '2027-01-15', deferral_months: 0,
  deferral_interest_policy: null,
  interest: { rate: Rate.fromPercentString('36.5'), unit: 'annual', rate_type: 'nominal', method: 'french', vat_rate: Rate.fromPercentString('16') },
  notes: null,
};

describe('domain → API mappers', () => {
  it('sends money as 2-decimal strings and rates as percentage strings', () => {
    expect(map.toPlanRequestDto(input)).toEqual({
      ...input, purchase_amount: '12000.00', down_payment: '0.00',
      interest: { rate: '36.5000', unit: 'annual', rate_type: 'nominal', method: 'french', vat_rate: '16.00' },
    });
  });

  it('sends interest: null for a plan without rate', () => {
    expect(map.toPlanRequestDto({ ...input, plan_type: 'no_interest', interest: null }).interest).toBeNull();
    expect(map.toPlanRequestDto({ ...input, interest: { ...input.interest!, vat_rate: null } }).interest?.vat_rate).toBeNull();
  });

  it('sends only the edited fields on update', () => {
    expect(map.toPlanUpdateDto({ concept: 'Nuevo', version: 2 })).toEqual({ concept: 'Nuevo', version: 2 });
    expect(map.toPlanUpdateDto({ purchase_amount: Money.from('10.00'), down_payment: Money.from('1.00'), interest: null, version: 3 }))
      .toEqual({ purchase_amount: '10.00', down_payment: '1.00', interest: null, version: 3 });
    expect(map.toManualChargeUpdateDto({ amount: Money.from('5.5'), version: 1 })).toEqual({ amount: '5.50', version: 1 });
    expect(map.toManualChargeUpdateDto({ notes: null, version: 1 })).toEqual({ notes: null, version: 1 });
  });

  it('serialises payments and manual charges', () => {
    expect(map.toPaymentRequestDto({ amount: Money.from('0.01'), paid_on: '2026-12-14', note: null })).toEqual({ amount: '0.01', paid_on: '2026-12-14', note: null });
    expect(map.toManualChargeRequestDto({ debt_id: 'd', concept: 'c', amount: Money.from('100'), due_date: '2026-12-20', notes: 'n' }).amount).toBe('100.00');
  });
});
