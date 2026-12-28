'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays } from 'date-fns';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { toCalendarString } from '@/shared/presentation/date-field';
import type { DebtFilters, NotificationFilters } from '../application/contracts';
import { debtsModule } from '../module';
import { debtQueryKeys } from '../infrastructure/query-keys';

const MONEY_DATA_STALE_TIME = 15_000;

export function useDebts(filters: DebtFilters) {
  return useQuery({ queryKey: debtQueryKeys.list(filters), queryFn: () => debtsModule.list(filters), staleTime: MONEY_DATA_STALE_TIME });
}

export function useDebtsSummary() {
  return useQuery({ queryKey: debtQueryKeys.summary(), queryFn: () => debtsModule.summary(), staleTime: MONEY_DATA_STALE_TIME });
}

export function useDebtDetail(debtId: string) {
  return useQuery({ queryKey: debtQueryKeys.detail(debtId), queryFn: () => debtsModule.get(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
}

export function useDebtResources(debtId: string) {
  const debt = useDebtDetail(debtId);
  const cycles = useQuery({ queryKey: debtQueryKeys.cycles(debtId), queryFn: () => debtsModule.cycles(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
  const cycle = useQuery({ queryKey: debtQueryKeys.currentCycle(debtId), queryFn: () => debtsModule.currentCycle(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
  const payments = useQuery({ queryKey: debtQueryKeys.payments(debtId), queryFn: () => debtsModule.payments(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
  const calendar = useQuery({ queryKey: debtQueryKeys.calendar(debtId), queryFn: () => debtsModule.calendar(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
  const reminders = useQuery({ queryKey: debtQueryKeys.reminders(debtId), queryFn: () => debtsModule.reminderSettings(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
  const amortization = useQuery({ queryKey: debtQueryKeys.amortization(debtId), queryFn: () => debtsModule.amortization(debtId), enabled: Boolean(debtId), staleTime: MONEY_DATA_STALE_TIME });
  return { debt, cycles, cycle, payments, calendar, reminders, amortization };
}

function useDebtInvalidation(debtId?: string) {
  const client = useQueryClient();
  return () => Promise.all([
    client.invalidateQueries({ queryKey: debtQueryKeys.all }),
    client.invalidateQueries({ queryKey: debtQueryKeys.notifications }),
    client.invalidateQueries({ queryKey: ['accounts'] }),
    client.invalidateQueries({ queryKey: ['dashboard'] }),
    ...(debtId ? [client.invalidateQueries({ queryKey: debtQueryKeys.detail(debtId) })] : []),
  ]);
}

export function useCreateDebt() {
  const invalidate = useDebtInvalidation();
  return useMutation({ mutationFn: ({ input, idempotencyKey }: { input: Parameters<typeof debtsModule.create>[0]; idempotencyKey: string }) => debtsModule.create(input, idempotencyKey), onSuccess: invalidate });
}

export function useUpdateDebt(debtId: string) {
  const invalidate = useDebtInvalidation(debtId);
  return useMutation({ mutationFn: (input: Parameters<typeof debtsModule.update>[1]) => debtsModule.update(debtId, input), onSuccess: invalidate });
}

export function useArchiveDebt(debtId: string) {
  const invalidate = useDebtInvalidation(debtId);
  return useMutation({ mutationFn: () => debtsModule.archive(debtId), onSuccess: invalidate });
}

export function useDebtCommand<TInput, TOutput>(debtId: string, command: (input: TInput) => Promise<TOutput>) {
  const invalidate = useDebtInvalidation(debtId);
  return useMutation({ mutationFn: command, onSuccess: invalidate });
}

export function useNotifications(filters: NotificationFilters = {}) {
  return useQuery({ queryKey: [...debtQueryKeys.notifications, filters], queryFn: () => debtsModule.notifications(filters), staleTime: MONEY_DATA_STALE_TIME });
}

export function useNotificationCommand<TInput>(command: (input: TInput) => Promise<unknown>) {
  const t = useTranslations('notifications');
  const invalidate = useDebtInvalidation();
  return useMutation({ mutationFn: command, onSuccess: invalidate, onError: () => toast.error(t('actionError')) });
}

/** The API takes a calendar date, not a timestamp. */
export function useSnoozeOneDay() {
  return useNotificationCommand((id: string) => debtsModule.snooze(id, toCalendarString(addDays(new Date(), 1))));
}
