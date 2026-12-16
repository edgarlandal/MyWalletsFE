import type { DebtFilters, DebtUpdateInput, DebtWriteInput, InstallmentPlanInput, NotificationFilters, PaymentInput, ReminderSettings, StatementInput } from './contracts';
import type { DebtReader } from './ports/debt-reader';
import type { DebtWriter } from './ports/debt-writer';

export const listDebts = (reader: DebtReader, filters: DebtFilters) => reader.list(filters);
export const getDebt = (reader: DebtReader, id: string) => reader.get(id);
export const getCycles = (reader: DebtReader, id: string) => reader.cycles(id);
export const getCurrentCycle = (reader: DebtReader, id: string) => reader.currentCycle(id);
export const getPayments = (reader: DebtReader, id: string) => reader.payments(id);
export const getPaymentCalendar = (reader: DebtReader, id: string) => reader.calendar(id);
export const getAmortization = (reader: DebtReader, id: string) => reader.amortization(id);
export const getInstallmentPlans = (reader: DebtReader, id: string) => reader.installmentPlans(id);
export const getReminderSettings = (reader: DebtReader, id: string) => reader.reminderSettings(id);
export const getNotifications = (reader: DebtReader, filters?: NotificationFilters) => reader.notifications(filters);

export const createDebt = (writer: DebtWriter, input: DebtWriteInput, key: string) => writer.create(input, key);
export const updateDebt = (writer: DebtWriter, id: string, input: DebtUpdateInput) => writer.update(id, input);
export const archiveDebt = (writer: DebtWriter, id: string) => writer.archive(id);
export const captureStatement = (writer: DebtWriter, id: string, cycleId: string, input: StatementInput) => writer.saveStatement(id, cycleId, input);
export const registerPayment = (writer: DebtWriter, id: string, input: PaymentInput, key: string) => writer.registerPayment(id, input, key);
export const editPayment = (writer: DebtWriter, debtId: string, paymentId: string, input: Partial<PaymentInput>) => writer.updatePayment(debtId, paymentId, input);
export const voidPayment = (writer: DebtWriter, debtId: string, paymentId: string, reason: string) => writer.voidPayment(debtId, paymentId, reason);
export const applyCreditBalance = (writer: DebtWriter, debtId: string, amount: string, cycleId: string, key: string) => writer.applyCreditBalance(debtId, amount, cycleId, key);
export const addInstallmentPlan = (writer: DebtWriter, id: string, input: InstallmentPlanInput) => writer.createInstallmentPlan(id, input);
export const saveReminderSettings = (writer: DebtWriter, id: string, input: ReminderSettings) => writer.updateReminderSettings(id, input);
export const readNotification = (writer: DebtWriter, id: string) => writer.markNotificationRead(id);
export const snoozeNotification = (writer: DebtWriter, id: string, until: string) => writer.snoozeNotification(id, until);
