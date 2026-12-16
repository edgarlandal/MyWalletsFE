import type { PlanFilters } from '../domain/entities/plan';

export const monthlyPaymentsKeys = {
  all: ['monthly-payments'] as const,
  months: () => [...monthlyPaymentsKeys.all, 'month'] as const,
  month: (month: string, debtId: string | null) => [...monthlyPaymentsKeys.months(), month, { debtId }] as const,
  projection: (from: string, to: string) => [...monthlyPaymentsKeys.all, 'projection', from, to] as const,
  upcoming: (days: number) => [...monthlyPaymentsKeys.all, 'upcoming', days] as const,
  plans: () => [...monthlyPaymentsKeys.all, 'plans'] as const,
  planList: (filters: PlanFilters) => [...monthlyPaymentsKeys.plans(), 'list', filters] as const,
  plan: (planId: string) => [...monthlyPaymentsKeys.plans(), 'detail', planId] as const,
  planInstallments: (planId: string) => [...monthlyPaymentsKeys.plan(planId), 'installments'] as const,
  accounts: () => [...monthlyPaymentsKeys.all, 'accounts'] as const,
  /** Preview is never cached as definitive data (gcTime 0); key only dedupes in-flight requests. */
  preview: (payload: string) => [...monthlyPaymentsKeys.all, 'preview', payload] as const,
};

/**
 * Root key of the Debts module's queries. Duplicated as a literal on purpose: this module must not import Debts
 * internals. Every money write here changes total debt and monthly payment, so both roots are invalidated.
 */
export const DEBTS_QUERY_ROOT = ['debts'] as const;

export const moneyWriteInvalidations = [monthlyPaymentsKeys.all, DEBTS_QUERY_ROOT] as const;
