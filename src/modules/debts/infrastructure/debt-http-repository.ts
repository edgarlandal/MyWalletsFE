import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type { DebtReader } from '../application/ports/debt-reader';
import type { DebtWriter } from '../application/ports/debt-writer';
import type { Amortization, CursorPage, Debt, DebtCycle, DebtFilters, DebtNotification, DebtPayment, DebtWriteInput, InstallmentPlan, InstallmentPlanInput, NotificationFilters, PaymentCalendarEntry, PaymentInput, ReminderSettings, StatementInput } from '../application/contracts';

function queryString(values: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) query.set(key, value);
  const result = query.toString();
  return result ? `?${result}` : '';
}

function jsonBody(body: unknown, idempotencyKey?: string): RequestInit {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
  return { method: 'POST', headers, body: JSON.stringify(body) };
}

export class DebtHttpRepository implements DebtReader, DebtWriter {
  list(filters: DebtFilters) {
    return apiRequest<CursorPage<Debt>>(`debts${queryString({
      kind: filters.kind, status: filters.status, cursor: filters.cursor,
      sort: filters.sort, direction: filters.direction, search: filters.search,
    })}`);
  }

  get(debtId: string) { return apiRequest<Debt>(`debts/${encodeURIComponent(debtId)}`); }
  cycles(debtId: string) { return apiRequest<CursorPage<DebtCycle>>(`debts/${encodeURIComponent(debtId)}/cycles`); }
  currentCycle(debtId: string) { return apiRequest<DebtCycle | null>(`debts/${encodeURIComponent(debtId)}/cycles/current`); }
  payments(debtId: string) { return apiRequest<CursorPage<DebtPayment>>(`debts/${encodeURIComponent(debtId)}/payments`); }
  calendar(debtId: string) { return apiRequest<PaymentCalendarEntry[]>(`debts/${encodeURIComponent(debtId)}/payment-calendar`); }
  amortization(debtId: string) { return apiRequest<Amortization>(`debts/${encodeURIComponent(debtId)}/amortization`); }
  installmentPlans(debtId: string) { return apiRequest<InstallmentPlan[]>(`debts/${encodeURIComponent(debtId)}/installment-plans`); }
  reminderSettings(debtId: string) { return apiRequest<ReminderSettings>(`debts/${encodeURIComponent(debtId)}/reminder-settings`); }
  notifications(filters: NotificationFilters = {}) {
    return apiRequest<CursorPage<DebtNotification>>(`notifications${queryString({ type: filters.type, status: filters.status, cursor: filters.cursor })}`);
  }

  create(input: DebtWriteInput) {
    return apiRequest<Debt>('debts', jsonBody(input, crypto.randomUUID()));
  }

  update(debtId: string, input: Partial<DebtWriteInput>) {
    return apiRequest<Debt>(`debts/${encodeURIComponent(debtId)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  }

  archive(debtId: string) {
    return apiRequest<Debt>(`debts/${encodeURIComponent(debtId)}/archive`, jsonBody({}));
  }

  saveStatement(debtId: string, cycleId: string, input: StatementInput) {
    return apiRequest<DebtCycle>(`debts/${encodeURIComponent(debtId)}/cycles/${encodeURIComponent(cycleId)}/statement`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  }

  registerPayment(debtId: string, input: PaymentInput, idempotencyKey: string) {
    return apiRequest<DebtPayment>(`debts/${encodeURIComponent(debtId)}/payments`, jsonBody(input, idempotencyKey));
  }

  updatePayment(debtId: string, paymentId: string, input: Partial<PaymentInput>) {
    return apiRequest<DebtPayment>(`debts/${encodeURIComponent(debtId)}/payments/${encodeURIComponent(paymentId)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  }

  voidPayment(debtId: string, paymentId: string) {
    return apiRequest<DebtPayment>(`debts/${encodeURIComponent(debtId)}/payments/${encodeURIComponent(paymentId)}/void`, jsonBody({}));
  }

  applyCreditBalance(debtId: string, amount: string, cycleId: string) {
    return apiRequest<Debt>(`debts/${encodeURIComponent(debtId)}/credit-balance/apply`, jsonBody({ amount, cycle_id: cycleId }));
  }

  createInstallmentPlan(debtId: string, input: InstallmentPlanInput, idempotencyKey: string) {
    return apiRequest<InstallmentPlan>(`debts/${encodeURIComponent(debtId)}/installment-plans`, jsonBody(input, idempotencyKey));
  }

  updateReminderSettings(debtId: string, input: ReminderSettings) {
    return apiRequest<ReminderSettings>(`debts/${encodeURIComponent(debtId)}/reminder-settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  }

  markNotificationRead(notificationId: string) {
    return apiRequest<DebtNotification>(`notifications/${encodeURIComponent(notificationId)}/read`, jsonBody({}));
  }

  snoozeNotification(notificationId: string, until: string) {
    return apiRequest<DebtNotification>(`notifications/${encodeURIComponent(notificationId)}/snooze`, jsonBody({ snoozed_until: until }));
  }
}
