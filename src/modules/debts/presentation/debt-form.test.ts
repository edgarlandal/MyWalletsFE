import { describe, expect, it } from 'vitest';
import { buildDebtSchema, nextAttempt, toWriteInput, type DebtFormValues } from './debt-form';

const empty: DebtFormValues = {
  name: 'Préstamo', issuerName: 'Banco', kind: 'personal_loan', currency: 'MXN', lastFour: '', creditLimit: '', originalAmount: '',
  currentBalance: '1000', statementDay: '', dueDay: '', nextDueDate: '', ratePercent: '', rateType: 'nominal', monthlyPayment: '', termMonths: '', notes: '',
};

describe('toWriteInput', () => {
  it('drops card fields left over after switching a card to a loan', () => {
    const input = toWriteInput({
      ...empty, lastFour: '1234', creditLimit: '50000', statementDay: '5', dueDay: '25',
      originalAmount: '20000', monthlyPayment: '1500', termMonths: '12', nextDueDate: '2027-01-15',
    });
    expect(input).not.toHaveProperty('credit_limit');
    expect(input).not.toHaveProperty('last_four_digits');
    expect(input).not.toHaveProperty('statement_day');
    expect(input).not.toHaveProperty('due_day');
    expect(input).toMatchObject({ kind: 'personal_loan', revolving: false, original_amount: '20000', term_months: 12, next_due_date: '2027-01-15' });
  });

  it('drops loan fields left over after switching a loan to a card', () => {
    const input = toWriteInput({
      ...empty, kind: 'credit_card', creditLimit: '50000', statementDay: '5', dueDay: '25',
      originalAmount: '20000', monthlyPayment: '1500', termMonths: '12', nextDueDate: '2027-01-15',
    });
    expect(input).toMatchObject({ kind: 'credit_card', revolving: true, credit_limit: '50000', statement_day: 5, due_day: 25 });
    for (const key of ['original_amount', 'monthly_payment', 'term_months', 'next_due_date']) expect(input).not.toHaveProperty(key);
  });

  it('sends the rate as a fraction with its unit, type and valid-from', () => {
    const input = toWriteInput({ ...empty, kind: 'credit_card', creditLimit: '50000', statementDay: '5', dueDay: '25', ratePercent: '45.5' });
    expect(input).toMatchObject({ ordinary_rate: '0.455', ordinary_rate_unit: 'annual', ordinary_rate_type: 'nominal' });
    expect(input.ordinary_rate_valid_from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('nextAttempt', () => {
  it('reuses the key for a retry of the same data and renews it when the data changes', () => {
    const first = nextAttempt(null, '{"name":"A"}');
    expect(nextAttempt(first, '{"name":"A"}').key).toBe(first.key);
    expect(nextAttempt(first, '{"name":"B"}').key).not.toBe(first.key);
  });
});

describe('buildDebtSchema', () => {
  const messages = { required: 'r', money: 'm', rate: 'rt', digits: 'd', day: 'dy', date: 'dt', monthlyPayment: 'mp' };
  const loan = { ...empty, originalAmount: '20000', termMonths: '12', nextDueDate: '2027-01-15' };

  it('rejects a monthly payment above the current balance', () => {
    const result = buildDebtSchema(messages, false).safeParse({ ...loan, monthlyPayment: '1000.01' });
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['monthlyPayment'], message: 'mp' })]);
  });

  it('accepts a monthly payment equal to the current balance', () => {
    expect(buildDebtSchema(messages, false).safeParse({ ...loan, monthlyPayment: '1000' }).success).toBe(true);
  });
});
