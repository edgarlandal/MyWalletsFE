import type { DebtFilters } from '../application/contracts';

export const debtQueryKeys = {
  all: ['debts'] as const,
  lists: () => [...debtQueryKeys.all, 'list'] as const,
  list: (filters: DebtFilters) => [...debtQueryKeys.lists(), filters] as const,
  detail: (id: string) => [...debtQueryKeys.all, 'detail', id] as const,
  cycles: (id: string) => [...debtQueryKeys.all, id, 'cycles'] as const,
  currentCycle: (id: string) => [...debtQueryKeys.all, id, 'current-cycle'] as const,
  payments: (id: string) => [...debtQueryKeys.all, id, 'payments'] as const,
  calendar: (id: string) => [...debtQueryKeys.all, id, 'calendar'] as const,
  amortization: (id: string) => [...debtQueryKeys.all, id, 'amortization'] as const,
  plans: (id: string) => [...debtQueryKeys.all, id, 'plans'] as const,
  reminders: (id: string) => [...debtQueryKeys.all, id, 'reminders'] as const,
  notifications: ['notifications'] as const,
};
