import type { Amortization, CursorPage, Debt, DebtCycle, DebtFilters, DebtNotification, DebtPayment, ItemList, NotificationFilters, PaymentCalendar, ReminderSettings, DebtsSummary } from '../contracts';

export interface DebtReader {
  list(filters: DebtFilters): Promise<CursorPage<Debt>>;
  get(debtId: string): Promise<Debt>;
  summary(): Promise<DebtsSummary>;
  cycles(debtId: string): Promise<ItemList<DebtCycle>>;
  currentCycle(debtId: string): Promise<Debt['current_cycle']>;
  payments(debtId: string): Promise<ItemList<DebtPayment>>;
  calendar(debtId: string): Promise<PaymentCalendar>;
  amortization(debtId: string): Promise<Amortization>;
  reminderSettings(debtId: string): Promise<ReminderSettings>;
  notifications(filters?: NotificationFilters): Promise<CursorPage<DebtNotification>>;
}
