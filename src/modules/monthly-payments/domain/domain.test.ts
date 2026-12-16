import { describe, expect, it } from 'vitest';
import { Money } from '@/shared/domain/money';
import { Rate } from '@/shared/domain/rate';
import type { PlanInput } from './entities/plan';
import { InvalidMonthlyPaymentInputError, isAccountRuleCode } from './errors';
import { normalizePlanInput } from './services/plan-request';
import { PLAN_TYPE_CONFIG } from './services/plan-type-config';
import { CalendarDate } from './value-objects/calendar-date';
import { YearMonth } from './value-objects/year-month';

describe('YearMonth', () => {
  it('parses, formats and navigates across year boundaries', () => {
    const december = YearMonth.parse('2026-12');
    expect(december.next().toString()).toBe('2027-01');
    expect(december.previous().toString()).toBe('2026-11');
    expect(YearMonth.parse('2027-01').addMonths(-13).toString()).toBe('2025-12');
    expect(december.addMonths(11).toString()).toBe('2027-11');
    expect(december.equals(YearMonth.parse('2026-12'))).toBe(true);
  });

  it('rejects malformed months and parses URL params leniently', () => {
    expect(() => YearMonth.parse('2026-13')).toThrow(RangeError);
    expect(() => YearMonth.parse('2026-1')).toThrow(RangeError);
    expect(YearMonth.tryParse('bad')).toBeNull();
    expect(YearMonth.tryParse(null)).toBeNull();
    expect(YearMonth.tryParse('2026-05')?.toString()).toBe('2026-05');
  });

  it('uses the local calendar for the current month', () => {
    expect(YearMonth.current(new Date(2026, 11, 31, 23, 59)).toString()).toBe('2026-12');
  });
});

describe('CalendarDate', () => {
  it('keeps calendar dates without time-zone shifts', () => {
    const date = CalendarDate.parse('2026-12-15');
    expect(date.toString()).toBe('2026-12-15');
    expect(date.toLocalDate().getDate()).toBe(15);
    expect(date.yearMonth.toString()).toBe('2026-12');
  });

  it('rejects impossible dates', () => {
    expect(() => CalendarDate.parse('2026-02-30')).toThrow(RangeError);
    expect(CalendarDate.isValid('2026-13-01')).toBe(false);
    expect(CalendarDate.isValid('15/12/2026')).toBe(false);
    expect(CalendarDate.isValid('2028-02-29')).toBe(true);
  });

  it('adds days and compares', () => {
    const date = CalendarDate.parse('2026-12-30');
    expect(date.addDays(3).toString()).toBe('2027-01-02');
    expect(date.compare(CalendarDate.parse('2026-12-31'))).toBe(-1);
    expect(date.compare(CalendarDate.parse('2026-12-01'))).toBe(1);
    expect(date.compare(CalendarDate.parse('2026-12-30'))).toBe(0);
    expect(CalendarDate.today(new Date(2026, 11, 14, 23, 30)).toString()).toBe('2026-12-14');
  });
});

describe('account rule codes', () => {
  it('recognises only the three API account rules', () => {
    expect(isAccountRuleCode('credit_limit_exceeded')).toBe(true);
    expect(isAccountRuleCode('monthly_payment_exceeds_debt')).toBe(true);
    expect(isAccountRuleCode('assigned_exceeds_debt')).toBe(true);
    expect(isAccountRuleCode('validation_error')).toBe(false);
    expect(isAccountRuleCode(undefined)).toBe(false);
  });
});

const interest = { rate: Rate.fromPercentString('36.00'), unit: 'annual', rate_type: 'nominal', method: 'french', vat_rate: null } as const;
const base: PlanInput = {
  debt_id: 'debt-1', concept: 'Compra ficticia', purchase_date: '2026-12-05', purchase_amount: Money.from('1200.00'),
  down_payment: Money.from('0.00'), plan_type: 'no_interest', installments: 12, first_due_date: '2027-01-15',
  deferral_months: 3, deferral_interest_policy: 'capitalize', interest, notes: null,
};

describe('normalizePlanInput', () => {
  it('never sends interest or deferral data in a no-interest plan', () => {
    const result = normalizePlanInput(base);
    expect(result.interest).toBeNull();
    expect(result.deferral_months).toBe(0);
    expect(result.deferral_interest_policy).toBeNull();
  });

  it('requires a rate for a plan with interest and drops deferral data', () => {
    expect(() => normalizePlanInput({ ...base, plan_type: 'with_interest', interest: null }))
      .toThrow(new InvalidMonthlyPaymentInputError('interest_required'));
    const result = normalizePlanInput({ ...base, plan_type: 'with_interest' });
    expect(result.interest).toBe(interest);
    expect(result.deferral_months).toBe(0);
  });

  it('requires a deferral policy only when a deferred plan has a rate', () => {
    expect(() => normalizePlanInput({ ...base, plan_type: 'deferred', deferral_interest_policy: null }))
      .toThrow(new InvalidMonthlyPaymentInputError('deferral_policy_required'));
    const withoutRate = normalizePlanInput({ ...base, plan_type: 'deferred', interest: null });
    expect(withoutRate.deferral_months).toBe(3);
    expect(withoutRate.deferral_interest_policy).toBeNull();
    expect(normalizePlanInput({ ...base, plan_type: 'deferred' }).deferral_interest_policy).toBe('capitalize');
  });

  it('declares the field rules per plan type', () => {
    expect(PLAN_TYPE_CONFIG.no_interest).toEqual({ interest: 'none', deferral: false });
    expect(PLAN_TYPE_CONFIG.with_interest.interest).toBe('required');
    expect(PLAN_TYPE_CONFIG.deferred).toEqual({ interest: 'optional', deferral: true });
  });
});
