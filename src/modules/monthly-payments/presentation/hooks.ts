'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlanFilters } from '../application/contracts';
import { monthlyPaymentsModule as mp } from '../module';

const STALE = 15_000;

export function useCalendar(from: string, to: string, debtId: string) {
  return useQuery({ queryKey: mp.keys.calendar(from, to, debtId), queryFn: () => mp.calendar(from, to, debtId || undefined), staleTime: STALE });
}
export function usePlans(filters: PlanFilters) {
  return useQuery({ queryKey: mp.keys.plans(filters), queryFn: () => mp.plans(filters), staleTime: STALE });
}
export function usePlan(planId: string) {
  return useQuery({ queryKey: mp.keys.plan(planId), queryFn: () => mp.plan(planId), staleTime: STALE });
}
export function useDebtOptions() {
  return useQuery({ queryKey: mp.keys.debtOptions(), queryFn: () => mp.debtOptions(), staleTime: STALE });
}
/** Under the ['accounts'] root so any write that touches an account refreshes the balances shown here. */
export function useSourceAccounts() {
  return useQuery({ queryKey: ['accounts', 'payment-sources'], queryFn: () => mp.accounts(), staleTime: STALE });
}

/** Every write changes a total debt (and maybe an account): refetch them from the API, never patch them locally. */
export function useMonthlyPaymentsCommand<TInput, TOutput>(command: (input: TInput) => Promise<TOutput>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: command,
    onSuccess: () => Promise.all(mp.writeInvalidations.map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}
