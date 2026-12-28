'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import Decimal from 'decimal.js';
import { AlertTriangle } from 'lucide-react';
import type { DebtsSummary } from '../application/contracts';
import { useDebtsSummary } from './query-hooks';
import { MoneyText } from '@/shared/presentation/money-text';
import { formatCalendarDate } from '@/shared/domain/calendar-date';

type Upcoming = DebtsSummary['upcoming'][number];

const isZero = (amount: string | null) => amount !== null && new Decimal(amount).isZero();

function UpcomingRow({ item }: { item: Upcoming }) {
  const t = useTranslations('debts.summary');
  const isCard = item.kind === 'credit_card';
  return <li className="summary-due-row">
    <Link href={`/debts/${item.debt_id}`} className="table-link">{item.name}</Link>
    <strong className="amount"><MoneyText amount={isCard ? item.no_interest_remaining : item.monthly_payment} currency="MXN" /></strong>
    <span>{t('dueOn', { date: formatCalendarDate(item.due_date), days: item.days_until_due })}</span>
    <span>{!isCard ? t('monthlyPayment') : isZero(item.minimum_remaining) ? t('minimumCovered') : <>{t('minimum')} <MoneyText amount={item.minimum_remaining} currency="MXN" /></>}</span>
  </li>;
}

/** Option B of the debt summary: what to pay in the next 30 days first, totals second. */
export function DebtsSummaryPanel() {
  const t = useTranslations('debts.summary');
  const query = useDebtsSummary();
  // The list below already reports loading and API errors; the summary just stays out of the way.
  if (!query.isSuccess) return null;
  const summary = query.data;
  if (summary.counts.cards + summary.counts.loans === 0) return null;

  const hasCards = summary.counts.cards > 0;
  const lead = hasCards ? summary.this_period.no_interest_remaining_total : summary.this_period.loan_payments_total;
  const next = summary.next_due;
  const utilization = summary.cards.utilization === null ? null : `${(Number(summary.cards.utilization) * 100).toFixed(1)} %`;

  return <section className="debts-summary" aria-labelledby="debts-summary-title">
    <div className="debts-summary-lead">
      <h2 id="debts-summary-title">{hasCards ? t('noInterestTitle') : t('loanPaymentsTitle')}</h2>
      <strong className="debts-summary-amount"><MoneyText amount={lead} currency="MXN" /></strong>
      {hasCards && <p>{isZero(summary.this_period.minimum_remaining_total) ? t('allMinimumsCovered') : <>{t('minimumNote')} <MoneyText amount={summary.this_period.minimum_remaining_total} currency="MXN" /></>}</p>}
      {summary.counts.overdue > 0 && <p className="debts-summary-alert"><AlertTriangle size={15} aria-hidden="true" />{t('overdue', { count: summary.counts.overdue })}</p>}
      {next ? <Link className="button debts-summary-cta" href={`/debts/${next.debt_id}`}>{t('payNext', { name: next.name })}</Link> : <p>{t('nothingDue')}</p>}
    </div>
    <div className="debts-summary-detail">
      <h3>{t('upcomingTitle')}</h3>
      {summary.upcoming.length ? <ol className="summary-due-list">{summary.upcoming.map((item) => <UpcomingRow key={item.debt_id} item={item} />)}</ol> : <p className="muted">{t('nothingDue')}</p>}
      {summary.counts.missing_statement > 0 && <p className="debts-summary-warning" role="status">{t('missingStatement', { count: summary.counts.missing_statement })}</p>}
      <div className="debts-summary-totals">
        <span>{t('totalBalance')} <strong className="amount"><MoneyText amount={summary.total_balance} currency="MXN" /></strong></span>
        {utilization && <span>{t('utilization')} <strong>{utilization}</strong></span>}
      </div>
    </div>
  </section>;
}
