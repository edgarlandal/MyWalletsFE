import { describe, expect, it } from 'vitest';
import { buildDebtSchema, nextAttempt, toUpdateInput, toWriteInput, type DebtFormValues } from './debt-form';
import type { Debt } from '../application/contracts';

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
  const messages = { required: 'r', money: 'm', rate: 'rt', digits: 'd', day: 'dy', date: 'dt', monthlyPayment: 'mp', notes: 'n' };
  const loan = { ...empty, originalAmount: '20000', termMonths: '12', nextDueDate: '2027-01-15' };

  it('rejects a monthly payment above the current balance', () => {
    const result = buildDebtSchema(messages).safeParse({ ...loan, monthlyPayment: '1000.01' });
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['monthlyPayment'], message: 'mp' })]);
  });

  it('accepts a monthly payment equal to the current balance', () => {
    expect(buildDebtSchema(messages).safeParse({ ...loan, monthlyPayment: '1000' }).success).toBe(true);
  });

  const stored = { current_balance: '500.00', monthly_payment: '1500.00' };
  const editing = { ...loan, currentBalance: '500.00', monthlyPayment: '1500.00', termMonths: '' };

  it('lets a loan whose payment already exceeds its balance be edited without retyping the term', () => {
    expect(buildDebtSchema(messages, stored).safeParse(editing).success).toBe(true);
  });

  it('still checks the monthly payment when it changes', () => {
    const result = buildDebtSchema(messages, stored).safeParse({ ...editing, monthlyPayment: '1600.00' });
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['monthlyPayment'], message: 'mp' })]);
  });

  it('requires the term when creating', () => {
    const result = buildDebtSchema(messages).safeParse({ ...loan, monthlyPayment: '100', termMonths: '' });
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['termMonths'], message: 'r' })]);
  });

  it('explains notes that are too long', () => {
    const result = buildDebtSchema(messages).safeParse({ ...loan, monthlyPayment: '100', notes: 'x'.repeat(501) });
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['notes'], message: 'n' })]);
  });
});

describe('toUpdateInput', () => {
  const debt = { current_balance: '500.00', monthly_payment: '1500.00', version: 3 } as Debt;
  const loan = { ...empty, currentBalance: '500', monthlyPayment: '1500', originalAmount: '20000' };

  it('omits amounts that did not change and includes those that did', () => {
    const same = toUpdateInput(loan, debt);
    expect(same).not.toHaveProperty('current_balance');
    expect(same).not.toHaveProperty('monthly_payment');
    expect(same.expected_version).toBe(3);
    expect(toUpdateInput({ ...loan, currentBalance: '400', monthlyPayment: '300' }, debt)).toMatchObject({ current_balance: '400', monthly_payment: '300' });
  });

  it('clears emptied notes and last four digits', () => {
    const input = toUpdateInput({ ...empty, kind: 'credit_card', creditLimit: '100', notes: '', lastFour: '' }, debt);
    expect(input).toMatchObject({ notes: null, last_four_digits: null });
  });
});
