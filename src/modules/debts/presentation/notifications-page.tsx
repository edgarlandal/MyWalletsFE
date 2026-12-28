'use client';

import { useTranslations } from 'next-intl';
import { parseAsString, useQueryStates } from 'nuqs';
import { Check, Clock3 } from 'lucide-react';
import type { NotificationStatus, NotificationType } from '../application/contracts';
import { debtsModule } from '../module';
import { useMaskText } from '@/shared/presentation/money-text';
import { useNotificationCommand, useNotifications, useSnoozeOneDay } from './query-hooks';
import { EmptyState } from './financial-components';

const notificationTypes: NotificationType[] = ['statement_cut_upcoming', 'payment_due_upcoming', 'payment_due_today', 'payment_overdue', 'payment_received', 'overpayment_detected', 'high_utilization'];
const notificationStatuses: NotificationStatus[] = ['pending', 'sent', 'read', 'dismissed'];

function isNotificationType(value: string): value is NotificationType { return notificationTypes.some((item) => item === value); }
function isNotificationStatus(value: string): value is NotificationStatus { return notificationStatuses.some((item) => item === value); }

export function NotificationsPage() {
  const t = useTranslations('notifications');
  const [filters, setFilters] = useQueryStates({ type: parseAsString.withDefault('all'), status: parseAsString.withDefault('all'), cursor: parseAsString.withDefault('') }, { history: 'push' });
  const type = isNotificationType(filters.type) ? filters.type : undefined;
  const status = isNotificationStatus(filters.status) ? filters.status : undefined;
  const query = useNotifications({ ...(type ? { type } : {}), ...(status ? { status } : {}), ...(filters.cursor ? { cursor: filters.cursor } : {}) });
  const maskText = useMaskText();
  const read = useNotificationCommand((id: string) => debtsModule.readNotification(id));
  const snooze = useSnoozeOneDay();

  return <>
    <div className="page-heading"><div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div></div>
    <div className="debt-toolbar"><select aria-label={t('allTypes')} value={filters.type} onChange={(event) => void setFilters({ type: event.target.value, cursor: '' })}><option value="all">{t('allTypes')}</option>{notificationTypes.map((value) => <option key={value} value={value}>{t(value)}</option>)}</select><select aria-label={t('allStatuses')} value={filters.status} onChange={(event) => void setFilters({ status: event.target.value, cursor: '' })}><option value="all">{t('allStatuses')}</option>{notificationStatuses.map((value) => <option key={value} value={value}>{t(value)}</option>)}</select></div>
    {query.isPending && <div className="panel debt-skeleton" aria-busy="true" />}
    {query.isError && <div className="panel error-state" role="alert"><p>{t('loadError')}</p><button type="button" className="button secondary" onClick={() => void query.refetch()}>{t('retry')}</button></div>}
    {query.isSuccess && query.data.items.length === 0 && <EmptyState title={t('empty')} description={t('emptyDescription')} />}
    {query.isSuccess && query.data.items.map((item) => <article className="panel notification-page-item" key={item.id}>
      <div><h2>{t(item.type)}</h2><p>{maskText(item.message)}</p><small className="muted">{item.due_date ?? new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.created_at))} · {t(item.status)}</small></div>
      {item.status !== 'read' && <div className="notification-actions"><button className="button secondary" type="button" onClick={() => read.mutate(item.id)} disabled={read.isPending}><Check size={15} />{t('markRead')}</button><button className="button secondary" type="button" onClick={() => snooze.mutate(item.id)} disabled={snooze.isPending}><Clock3 size={15} />{t('snoozeOneDay')}</button></div>}
    </article>)}
    {query.isSuccess && <nav className="pagination" aria-label={t('pagination')}><span>{t('total', { total: query.data.total })}</span><button className="button secondary" type="button" disabled={!query.data.next_cursor} onClick={() => void setFilters({ cursor: query.data.next_cursor ?? '' })}>{t('next')}</button></nav>}
  </>;
}
