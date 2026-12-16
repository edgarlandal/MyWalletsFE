import { DebtHttpRepository } from './infrastructure/debt-http-repository';
import * as useCases from './application/use-cases';

const repository = new DebtHttpRepository();

export const debtsModule = {
  list: (filters: Parameters<typeof useCases.listDebts>[1]) => useCases.listDebts(repository, filters),
  get: (id: string) => useCases.getDebt(repository, id),
  cycles: (id: string) => useCases.getCycles(repository, id),
  currentCycle: (id: string) => useCases.getCurrentCycle(repository, id),
  payments: (id: string) => useCases.getPayments(repository, id),
  calendar: (id: string) => useCases.getPaymentCalendar(repository, id),
  amortization: (id: string) => useCases.getAmortization(repository, id),
  plans: (id: string) => useCases.getInstallmentPlans(repository, id),
  reminderSettings: (id: string) => useCases.getReminderSettings(repository, id),
  notifications: (filters?: Parameters<typeof useCases.getNotifications>[1]) => useCases.getNotifications(repository, filters),
  create: (input: Parameters<typeof useCases.createDebt>[1]) => useCases.createDebt(repository, input, crypto.randomUUID()),
  update: (id: string, input: Parameters<typeof useCases.updateDebt>[2]) => useCases.updateDebt(repository, id, input),
  archive: (id: string) => useCases.archiveDebt(repository, id),
  saveStatement: (id: string, cycleId: string, input: Parameters<typeof useCases.captureStatement>[3]) => useCases.captureStatement(repository, id, cycleId, input),
  pay: (id: string, input: Parameters<typeof useCases.registerPayment>[2], key: string) => useCases.registerPayment(repository, id, input, key),
  editPayment: (id: string, paymentId: string, input: Parameters<typeof useCases.editPayment>[3]) => useCases.editPayment(repository, id, paymentId, input),
  voidPayment: (id: string, paymentId: string, reason: string) => useCases.voidPayment(repository, id, paymentId, reason),
  applyCredit: (id: string, amount: string, cycleId: string) => useCases.applyCreditBalance(repository, id, amount, cycleId, crypto.randomUUID()),
  addPlan: (id: string, input: Parameters<typeof useCases.addInstallmentPlan>[2]) => useCases.addInstallmentPlan(repository, id, input),
  saveReminders: (id: string, input: Parameters<typeof useCases.saveReminderSettings>[2]) => useCases.saveReminderSettings(repository, id, input),
  readNotification: (id: string) => useCases.readNotification(repository, id),
  snooze: (id: string, until: string) => useCases.snoozeNotification(repository, id, until),
};
