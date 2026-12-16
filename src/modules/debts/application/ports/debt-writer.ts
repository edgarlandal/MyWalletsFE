import type { Debt, DebtPayment, DebtUpdateInput, DebtWriteInput, InstallmentPlan, InstallmentPlanInput, PaymentInput, ReminderSettings, StatementInput } from '../contracts';

export interface DebtWriter {
  create(input: DebtWriteInput, idempotencyKey: string): Promise<Debt>;
  update(debtId: string, input: DebtUpdateInput): Promise<Debt>;
  archive(debtId: string): Promise<void>;
  saveStatement(debtId: string, cycleId: string, input: StatementInput): Promise<Debt['current_cycle']>;
  registerPayment(debtId: string, input: PaymentInput, idempotencyKey: string): Promise<DebtPayment>;
  updatePayment(debtId: string, paymentId: string, input: Partial<PaymentInput>): Promise<DebtPayment>;
  /** The API requires a reason for its audit trail. */
  voidPayment(debtId: string, paymentId: string, reason: string): Promise<void>;
  applyCreditBalance(debtId: string, amount: string, cycleId: string, idempotencyKey: string): Promise<Debt['current_cycle']>;
  createInstallmentPlan(debtId: string, input: InstallmentPlanInput): Promise<InstallmentPlan>;
  updateReminderSettings(debtId: string, input: ReminderSettings): Promise<ReminderSettings>;
  markNotificationRead(notificationId: string): Promise<void>;
  /** `until` is a calendar date (YYYY-MM-DD). */
  snoozeNotification(notificationId: string, until: string): Promise<void>;
}
