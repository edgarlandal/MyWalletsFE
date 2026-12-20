import type { PlanFilters } from '../application/contracts';

export const monthlyPaymentsKeys = {
  all: ['monthly-payments'] as const,
  calendar: (from: string, to: string, debtId: string) => [...monthlyPaymentsKeys.all, 'calendar', from, to, debtId] as const,
  plans: (filters: PlanFilters) => [...monthlyPaymentsKeys.all, 'plans', filters] as const,
  plan: (planId: string) => [...monthlyPaymentsKeys.all, 'plan', planId] as const,
  debtOptions: () => [...monthlyPaymentsKeys.all, 'debt-options'] as const,
};

/**
 * Every write here moves a total debt and maybe an account balance. Debts, accounts and dashboard roots are
 * literals on purpose: this module must not import other modules' internals.
 */
export const writeInvalidations = [monthlyPaymentsKeys.all, ['debts'], ['accounts'], ['dashboard']] as const;
