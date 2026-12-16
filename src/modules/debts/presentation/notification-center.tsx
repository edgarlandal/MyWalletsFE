'use client';

import { toCalendarString } from '@/shared/presentation/date-field';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { addDays } from 'date-fns';
import { Bell, BellRing, Check, Clock3 } from 'lucide-react';
import { debtsModule } from '../module';
import { useNotificationCommand, useNotifications } from './query-hooks';

export function NotificationCenter() {
  const t = useTranslations('notifications');
  const [open, setOpen] = useState(false);
  const query = useNotifications();
  const read = useNotificationCommand((id: string) => debtsModule.readNotification(id));
  const snooze = useNotificationCommand((input: { id: string; until: string }) => debtsModule.snooze(input.id, input.until));
  const items = query.data?.items ?? [];
  const unread = items.filter((item) => item.status === 'pending' || item.status === 'sent').length;

  function snoozeUntilTomorrow(id: string) {
    return snooze.mutate({ id, until: toCalendarString(addDays(new Date(), 1)) });
  }

  return <div className="notification-center">
    <button type="button" className="notification-trigger" aria-label={t('openCenter')} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      {unread > 0 ? <BellRing size={18} /> : <Bell size={18} />}{unread > 0 && <span className="notification-count">{unread}</span>}
    </button>
    {open && <section className="notification-popover" aria-label={t('title')}>
      <header><strong>{t('title')}</strong><Link href="/notifications" onClick={() => setOpen(false)}>{t('viewAll')}</Link></header>
      {query.isPending && <div className="notification-empty" aria-busy="true" />}
      {query.isError && <p role="alert" className="form-error">{t('loadError')}</p>}
      {query.isSuccess && items.length === 0 && <p className="notification-empty-text">{t('empty')}</p>}
      {items.slice(0, 5).map((item) => <article key={item.id} className={`notification-item ${item.status === 'read' ? 'is-read' : ''}`}>
        <strong>{t(item.type)}</strong><p>{item.message}</p><small>{item.due_date ?? new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' }).format(new Date(item.created_at))}</small>
        {item.status !== 'read' && <div className="notification-actions"><button type="button" onClick={() => read.mutate(item.id)} disabled={read.isPending}><Check size={14} />{t('markRead')}</button><button type="button" onClick={() => snoozeUntilTomorrow(item.id)} disabled={snooze.isPending}><Clock3 size={14} />{t('snoozeOneDay')}</button></div>}
      </article>)}
    </section>}
  </div>;
}
