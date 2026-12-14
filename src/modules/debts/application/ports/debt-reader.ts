import type { Amortization, CursorPage, Debt, DebtCycle, DebtFilters, DebtNotification, DebtPayment, InstallmentPlan, NotificationFilters, PaymentCalendarEntry, ReminderSettings } from '../contracts';

export interface DebtReader {
  list(filters: DebtFilters): Promise<CursorPage<Debt>>;
  get(debtId: string): Promise<Debt>;
  cycles(debtId: string): Promise<CursorPage<DebtCycle>>;
  currentCycle(debtId: string): Promise<Debt['current_cycle']>;
  payments(debtId: string): Promise<CursorPage<DebtPayment>>;
  calendar(debtId: string): Promise<PaymentCalendarEntry[]>;
  amortization(debtId: string): Promise<Amortization>;
  installmentPlans(debtId: string): Promise<InstallmentPlan[]>;
  reminderSettings(debtId: string): Promise<ReminderSettings>;
  notifications(filters?: NotificationFilters): Promise<CursorPage<DebtNotification>>;
}
