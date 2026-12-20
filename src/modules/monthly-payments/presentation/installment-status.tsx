'use client';

import Decimal from 'decimal.js';
import { useTranslations } from 'next-intl';
import { formatMoney } from '@/shared/domain/money';
import type { Installment } from '../application/contracts';

/** Pending, paid, partially paid ($X of $Y) and overpaid, as the API reports them. */
export function InstallmentStatus({ installment, currency = 'MXN' }: { installment: Installment; currency?: string }) {
  const t = useTranslations('monthlyPayments');
  if (installment.status === 'pending') return <span className="pill">{t('pending')}</span>;
  const partial = new Decimal(installment.paid_amount).lt(installment.amount);
  const overpaid = new Decimal(installment.overpaid_amount).gt(0);
  return <span className="installment-status">
    <span className="cycle-badge cycle-badge-paid">{partial ? t('paidPartial', { paid: formatMoney(installment.paid_amount, currency), amount: formatMoney(installment.amount, currency) }) : t('paid')}</span>
    {overpaid && <small className="muted">{t('overpaid', { amount: formatMoney(installment.overpaid_amount, currency) })}</small>}
  </span>;
}

export function formatMonth(month: string, locale = 'es-MX') {
  const [year, value] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year ?? 0, (value ?? 1) - 1, 1));
}
