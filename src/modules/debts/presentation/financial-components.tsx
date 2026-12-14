'use client';

import { useTranslations } from 'next-intl';
import { AlertCircle, BadgeCheck, CheckCircle2, Clock3, CircleDollarSign, Hourglass, XCircle } from 'lucide-react';
import Decimal from 'decimal.js';
import type { CycleStatus, Debt } from '../application/contracts';
import { formatMoney } from '@/shared/domain/money';

const cycleIcons = {
  upcoming: Clock3,
  open_to_pay: CircleDollarSign,
  partially_paid: Hourglass,
  minimum_paid: BadgeCheck,
  paid: CheckCircle2,
  overpaid: CircleDollarSign,
  overdue: AlertCircle,
} satisfies Record<CycleStatus, typeof Clock3>;

export function CycleStatusBadge({ status }: { status: CycleStatus }) {
  const t = useTranslations('debts.cycleStatus');
  const Icon = cycleIcons[status];
  return <span className={`cycle-badge cycle-badge-${status}`}><Icon size={15} aria-hidden="true" />{t(status)}</span>;
}

export function UtilizationBar({ ratio, currency, used, limit }: { ratio: string | null; currency: string; used: string; limit: string | null }) {
  const t = useTranslations('debts');
  if (ratio === null || limit === null) return <p className="muted">{t('utilizationUnavailable')}</p>;
  const percent = new Decimal(ratio).mul(100).toFixed(1);
  const clampedRatio = Decimal.min(Decimal.max(new Decimal(ratio), 0), 1).toString();
  const clampedPercent = new Decimal(clampedRatio).mul(100).toFixed(1);
  return <div className="utilization">
    <div className="utilization-label"><span>{t('utilization')}</span><strong>{percent}%</strong></div>
    <div className="utilization-track" aria-hidden="true"><span className="utilization-fill" style={{ width: `${clampedPercent}%` }} /></div>
    <small className="muted">{formatMoney(used, currency)} {t('of')} {formatMoney(limit, currency)}</small>
  </div>;
}

export function DataOriginBadge({ origin }: { origin: Debt['balance_origin'] }) {
  const t = useTranslations('debts.origin');
  return <span className={`origin-badge origin-${origin}`}>{t(origin)}</span>;
}

export function LastUpdated({ timestamp }: { timestamp: string | null }) {
  const t = useTranslations('debts');
  if (!timestamp) return <small className="muted">{t('notUpdated')}</small>;
  return <small className="muted">{t('lastUpdated', { date: new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp))})}</small>;
}

export function DebtMoney({ amount, currency, masked = false }: { amount: string | null; currency: string; masked?: boolean }) {
  const t = useTranslations('privacy');
  if (amount === null) return <span className="muted">—</span>;
  return <span>{masked ? t('masked') : formatMoney(amount, currency)}</span>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="empty-state"><XCircle size={22} aria-hidden="true" /><h2>{title}</h2><p>{description}</p>{action}</div>;
}

export function EstimateDisclaimer() {
  const t = useTranslations('debts');
  return <p className="estimate-disclaimer"><span>{t('estimated')}</span> {t('estimateDisclaimer')}</p>;
}
