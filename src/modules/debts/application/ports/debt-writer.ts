import type { Debt, DebtNotification, DebtPayment, DebtWriteInput, InstallmentPlan, InstallmentPlanInput, PaymentInput, ReminderSettings, StatementInput } from '../contracts';

export interface DebtWriter {
  create(input: DebtWriteInput): Promise<Debt>;
  update(debtId: string, input: Partial<DebtWriteInput>): Promise<Debt>;
  archive(debtId: string): Promise<Debt>;
  saveStatement(debtId: string, cycleId: string, input: StatementInput): Promise<Debt['current_cycle']>;
  registerPayment(debtId: string, input: PaymentInput, idempotencyKey: string): Promise<DebtPayment>;
  updatePayment(debtId: string, paymentId: string, input: Partial<PaymentInput>): Promise<DebtPayment>;
  voidPayment(debtId: string, paymentId: string): Promise<DebtPayment>;
  applyCreditBalance(debtId: string, amount: string, cycleId: string): Promise<Debt>;
  createInstallmentPlan(debtId: string, input: InstallmentPlanInput, idempotencyKey: string): Promise<InstallmentPlan>;
  updateReminderSettings(debtId: string, input: ReminderSettings): Promise<ReminderSettings>;
  markNotificationRead(notificationId: string): Promise<DebtNotification>;
  snoozeNotification(notificationId: string, until: string): Promise<DebtNotification>;
}
