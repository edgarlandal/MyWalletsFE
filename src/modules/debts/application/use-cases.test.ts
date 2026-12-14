import { describe, expect, it, vi } from 'vitest';
import * as cases from './use-cases';
import type { DebtReader } from './ports/debt-reader';
import type { DebtWriter } from './ports/debt-writer';

const result = { accepted: true };

function readerFake() {
  const call = vi.fn(async () => result);
  return {
    port: {
      list: call, get: call, cycles: call, currentCycle: call, payments: call, calendar: call,
      amortization: call, installmentPlans: call, reminderSettings: call, notifications: call,
    } as unknown as DebtReader,
    call,
  };
}

function writerFake() {
  const call = vi.fn(async () => result);
  return {
    port: {
      create: call, update: call, archive: call, saveStatement: call, registerPayment: call,
      updatePayment: call, voidPayment: call, applyCreditBalance: call, createInstallmentPlan: call,
      updateReminderSettings: call, markNotificationRead: call, snoozeNotification: call,
    } as unknown as DebtWriter,
    call,
  };
}

describe('debt application use cases', () => {
  it('delegates every read operation with its original identifiers and filters', async () => {
    const fake = readerFake();
    const filters = { kind: 'credit_card' as const, cursor: 'cursor-1' };
    const reads: Array<Promise<unknown>> = [
      cases.listDebts(fake.port, filters), cases.getDebt(fake.port, 'debt-1'), cases.getCycles(fake.port, 'debt-1'),
      cases.getCurrentCycle(fake.port, 'debt-1'), cases.getPayments(fake.port, 'debt-1'), cases.getPaymentCalendar(fake.port, 'debt-1'),
      cases.getAmortization(fake.port, 'debt-1'), cases.getInstallmentPlans(fake.port, 'debt-1'),
      cases.getReminderSettings(fake.port, 'debt-1'), cases.getNotifications(fake.port, { status: 'pending' }),
    ];
    await Promise.all(reads);
    expect(fake.call).toHaveBeenCalledTimes(10);
    expect(fake.call).toHaveBeenNthCalledWith(1, filters);
    expect(fake.call).toHaveBeenNthCalledWith(2, 'debt-1');
    expect(fake.call).toHaveBeenNthCalledWith(10, { status: 'pending' });
  });

  it('delegates every write operation and preserves the payment idempotency key', async () => {
    const fake = writerFake();
    const debtInput = { name: 'Ficticia', kind: 'credit_card' as const, revolving: true, issuer_name: 'Prueba', currency: 'MXN', current_balance: '0.00' };
    const payment = { amount: '12.34', paid_on: '2026-12-13', kind: 'regular' as const };
    const statement = { statement_date: '2026-12-10', due_date: '2026-12-30', statement_balance: '20.00', minimum_payment: '1.00', no_interest_payment: '20.00' };
    const reminders = { statement_reminder_enabled: true, payment_reminder_enabled: true, days_before: [3], monthly_recurrence: true, high_utilization_threshold: null };
    const plan = { name: 'Plan ficticio', original_amount: '100.00', monthly_payment: '10.00', term_months: 10, paid_installments: 0 };
    await Promise.all([
      cases.createDebt(fake.port, debtInput), cases.updateDebt(fake.port, 'debt-1', debtInput), cases.archiveDebt(fake.port, 'debt-1'),
      cases.captureStatement(fake.port, 'debt-1', 'cycle-1', statement), cases.registerPayment(fake.port, 'debt-1', payment, 'attempt-1'),
      cases.editPayment(fake.port, 'debt-1', 'payment-1', payment), cases.voidPayment(fake.port, 'debt-1', 'payment-1'),
      cases.applyCreditBalance(fake.port, 'debt-1', '1.00', 'cycle-1'), cases.addInstallmentPlan(fake.port, 'debt-1', plan, 'attempt-2'),
      cases.saveReminderSettings(fake.port, 'debt-1', reminders), cases.readNotification(fake.port, 'notification-1'),
      cases.snoozeNotification(fake.port, 'notification-1', '2026-12-14T00:00:00Z'),
    ]);
    expect(fake.call).toHaveBeenCalledTimes(12);
    expect(fake.call).toHaveBeenCalledWith('debt-1', payment, 'attempt-1');
    expect(fake.call).toHaveBeenCalledWith('debt-1', plan, 'attempt-2');
  });
});
