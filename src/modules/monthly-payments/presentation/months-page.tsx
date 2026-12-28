'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Decimal from 'decimal.js';
import { parseAsString, useQueryStates } from 'nuqs';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsDownUp, ChevronsUpDown, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { MoneyText, useFormatMoney } from '@/shared/presentation/money-text';
import { AppError } from '@/shared/domain/errors';
import { YearMonth } from '../domain/value-objects/year-month';
import type { CalendarDebt, CalendarEntry } from '../application/contracts';
import { monthlyPaymentsModule as mp } from '../module';
import { useCalendar, useDebtOptions, useMonthlyPaymentsCommand, usePlans } from './hooks';
import { InstallmentStatus, formatMonth } from './installment-status';
import { PaymentDialog, type PaymentTarget } from './payment-dialog';

const RANGE = 6;

function EntryRow({ entry, term, onPay }: { entry: CalendarEntry; term: number | undefined; onPay: (target: PaymentTarget) => void }) {
  const t = useTranslations('monthlyPayments');
  const unpay = useMonthlyPaymentsCommand((installmentId: string) => mp.unpayInstallment(installmentId));
  const { installment } = entry;
  const paid = installment.status === 'paid';
  const label = `${entry.description} ${installment.number}/${term ?? '?'}`;
  function toggle() {
    if (unpay.isPending) return;
    if (!paid) { onPay({ type: 'installment', installmentId: installment.id, amount: installment.amount, title: label }); return; }
    unpay.mutate(installment.id, {
      onSuccess: () => toast.success(t('unpaid')),
      onError: (error) => toast.error(error instanceof AppError ? error.message : t('saveError')),
    });
  }
  return <li className="mp-entry">
    <input type="checkbox" checked={paid} disabled={unpay.isPending} onChange={toggle} aria-label={paid ? t('unmarkLabel', { name: label }) : t('markLabel', { name: label })} />
    <Link href={`/monthly-payments/plans/${entry.plan_id}`} className="table-link">{entry.description}</Link>
    <span className="muted">{installment.number}/{term ?? '?'}</span>
    <span className="amount"><MoneyText amount={installment.amount} /></span>
    <InstallmentStatus installment={installment} />
  </li>;
}

function DebtGroup({ month, debt, terms, onPay, collapsed, onToggle }: { month: string; debt: CalendarDebt; terms: Map<string, number>; onPay: (target: PaymentTarget) => void; collapsed: boolean; onToggle: () => void }) {
  const t = useTranslations('monthlyPayments');
  const money = useFormatMoney();
  const pendingRows = debt.entries.filter((entry) => entry.installment.status === 'pending');
  // What "Pagar mes" will settle: the pending rows' amounts, added with Decimal (never float).
  const pending = pendingRows.reduce((sum, entry) => sum.plus(entry.installment.amount), new Decimal(0)).toFixed(2);
  const listId = `mp-entries-${month}-${debt.debt_id}`;
  return <section className={`mp-debt${collapsed ? ' collapsed' : ''}`} aria-label={debt.debt_name}>
    <div className="mp-debt-head">
      <button type="button" className="icon-button mp-debt-toggle" aria-expanded={!collapsed} aria-controls={listId} aria-label={collapsed ? t('expandDebt', { name: debt.debt_name }) : t('collapseDebt', { name: debt.debt_name })} onClick={onToggle}><ChevronDown size={16} /></button>
      <div><strong>{debt.debt_name}</strong><small className="muted">{t('debtTotals', { total: money(debt.total), paid: money(debt.paid) })}</small></div>
      {pendingRows.length > 0 && <button type="button" className="button secondary" onClick={() => onPay({ type: 'month', debtId: debt.debt_id, debtName: debt.debt_name, month, pending })}>{t('payMonth')}</button>}
    </div>
    {!collapsed && <ul id={listId} className="mp-entries">{debt.entries.map((entry) => <EntryRow key={entry.installment.id} entry={entry} term={terms.get(entry.plan_id)} onPay={onPay} />)}</ul>}
  </section>;
}

export function MonthsPage() {
  const t = useTranslations('monthlyPayments');
  const [params, setParams] = useQueryStates({ from: parseAsString.withDefault(''), debt: parseAsString.withDefault('') }, { history: 'push' });
  const from = YearMonth.tryParse(params.from) ?? YearMonth.current();
  const to = from.addMonths(RANGE - 1);
  const calendar = useCalendar(from.toString(), to.toString(), params.debt);
  const debts = useDebtOptions();
  const plans = usePlans({});
  const terms = new Map((plans.data ?? []).map((plan) => [plan.id, plan.term_months]));
  const [paying, setPaying] = useState<PaymentTarget | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const groupKeys = (calendar.data ?? []).flatMap((month) => month.debts.map((debt) => `${month.month}:${debt.debt_id}`));
  const allCollapsed = groupKeys.length > 0 && groupKeys.every((key) => collapsed.has(key));
  const toggle = (key: string) => setCollapsed((prev) => { const next = new Set(prev); if (!next.delete(key)) next.add(key); return next; });

  return <>
    <div className="page-heading"><div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><div className="page-actions"><Link className="button" href="/monthly-payments/new"><Plus size={17} />{t('newPlan')}</Link></div></div>
    <p className="panel mp-notice" role="note">{t('onlyHereNotice')}</p>
    <section className="debt-toolbar" aria-label={t('filters')}>
      <div className="mp-range">
        <button type="button" className="button secondary" onClick={() => void setParams({ from: from.addMonths(-RANGE).toString() })} aria-label={t('previousRange')}><ChevronLeft size={16} /></button>
        <span aria-live="polite">{formatMonth(from.toString())} – {formatMonth(to.toString())}</span>
        <button type="button" className="button secondary" onClick={() => void setParams({ from: from.addMonths(RANGE).toString() })} aria-label={t('nextRange')}><ChevronRight size={16} /></button>
        <button type="button" className="button secondary" onClick={() => void setParams({ from: '' })}>{t('thisMonth')}</button>
      </div>
      <select aria-label={t('debtFilter')} value={params.debt} onChange={(event) => void setParams({ debt: event.target.value })}>
        <option value="">{t('allDebts')}</option>
        {debts.data?.map((debt) => <option key={debt.id} value={debt.id}>{debt.name}{debt.last_four_digits ? ` · ${debt.last_four_digits}` : ''}</option>)}
      </select>
      {groupKeys.length > 0 && <button type="button" className="button secondary" onClick={() => setCollapsed(allCollapsed ? new Set() : new Set(groupKeys))}>{allCollapsed ? <ChevronsUpDown size={16} /> : <ChevronsDownUp size={16} />}{allCollapsed ? t('expandAll') : t('collapseAll')}</button>}
    </section>
    {calendar.isPending && <div className="panel debt-skeleton" aria-busy="true" />}
    {calendar.isError && <section className="panel error-state" role="alert"><p>{calendar.error instanceof AppError ? calendar.error.message : t('loadError')}</p><button type="button" className="button secondary" onClick={() => void calendar.refetch()}><RefreshCw size={15} />{t('retry')}</button></section>}
    {calendar.data && <div className="mp-months">{calendar.data.map((month) => <article key={month.month} className="panel mp-month">
      <div className="panel-head"><h2>{formatMonth(month.month)}</h2></div>
      <dl className="mp-totals">
        <div><dt>{t('total')}</dt><dd><MoneyText amount={month.total} /></dd></div>
        <div><dt>{t('paidTotal')}</dt><dd><MoneyText amount={month.paid} /></dd></div>
        <div><dt>{t('pendingTotal')}</dt><dd><MoneyText amount={month.pending} /></dd></div>
      </dl>
      {month.debts.length === 0 ? <p className="muted">{t('emptyMonth')}</p> : month.debts.map((debt) => <DebtGroup key={debt.debt_id} month={month.month} debt={debt} terms={terms} onPay={setPaying} collapsed={collapsed.has(`${month.month}:${debt.debt_id}`)} onToggle={() => toggle(`${month.month}:${debt.debt_id}`)} />)}
    </article>)}</div>}
    {paying && <PaymentDialog target={paying} onClose={() => setPaying(null)} />}
  </>;
}
