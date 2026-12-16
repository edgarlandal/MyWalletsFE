import type { Amortization, CursorPage, Debt, DebtCycle, DebtFilters, DebtNotification, DebtPayment, InstallmentPlan, ItemList, NotificationFilters, PaymentCalendar, ReminderSettings } from '../contracts';

export interface DebtReader {
  list(filters: DebtFilters): Promise<CursorPage<Debt>>;
  get(debtId: string): Promise<Debt>;
  cycles(debtId: string): Promise<ItemList<DebtCycle>>;
  currentCycle(debtId: string): Promise<Debt['current_cycle']>;
  payments(debtId: string): Promise<ItemList<DebtPayment>>;
  calendar(debtId: string): Promise<PaymentCalendar>;
  amortization(debtId: string): Promise<Amortization>;
  installmentPlans(debtId: string): Promise<InstallmentPlan[]>;
  reminderSettings(debtId: string): Promise<ReminderSettings>;
  notifications(filters?: NotificationFilters): Promise<CursorPage<DebtNotification>>;
}
