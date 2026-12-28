'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { debounce, parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { ArrowDownAZ, ArrowUpAZ, BellOff, ChevronLeft, ChevronRight, Plus, RefreshCw } from 'lucide-react';
import type { Debt, DebtFilters, DebtKind, DebtStatus } from '../application/contracts';
import { useDebts } from './query-hooks';
import { CycleStatusBadge, DataOriginBadge, EmptyState, LastUpdated, UtilizationBar } from './financial-components';
import { formatCalendarDate } from '@/shared/domain/calendar-date';
import { MoneyText } from '@/shared/presentation/money-text';
import { DebtForm } from './debt-form';
import { DebtsSummaryPanel } from './debts-summary';
import { AppError } from '@/shared/domain/errors';

const debtKinds: DebtKind[] = ['credit_card', 'personal_loan', 'auto_loan', 'mortgage', 'other'];
const debtStatuses: DebtStatus[] = ['active', 'archived'];
const CARDS_PER_PAGE = 6;
const SEARCH_DELAY_MS = 300;

function isDebtKind(value: string): value is DebtKind { return debtKinds.some((kind) => kind === value); }
function isDebtStatus(value: string): value is DebtStatus { return debtStatuses.some((status) => status === value); }


function DebtCard({ debt }: { debt: Debt }) {
  const t = useTranslations('debts');
  const kindT = useTranslations('debts.kinds');
  const currency = debt.currency;
  return <article className="debt-card panel">
    <div className="debt-card-heading"><div><h2>{debt.name}</h2><p>{kindT(debt.kind)} · {debt.issuer?.name ?? '—'}{debt.last_four_digits ? ` · ${t('lastFourShort', { digits: debt.last_four_digits })}` : ''}</p></div><Link href={`/debts/${debt.id}`} className="button secondary">{t('details')}</Link></div>
    <div className="debt-card-balance"><div><small>{t('currentBalance')}</small><strong><MoneyText amount={debt.current_balance} currency={currency} /></strong></div><div><small>{debt.revolving ? t('creditLimitShort') : t('originalAmountShort')}</small><strong><MoneyText amount={debt.revolving ? debt.credit_limit : debt.original_amount} currency={currency} /></strong></div><div><small>{t('availableCredit')}</small><strong><MoneyText amount={debt.available_credit} currency={currency} /></strong></div></div>
    {debt.revolving && <UtilizationBar ratio={debt.credit_utilization} currency={currency} used={debt.current_balance} limit={debt.credit_limit} />}
    <div className="debt-card-footer"><div>{debt.current_cycle ? <CycleStatusBadge status={debt.current_cycle.status} /> : <span className="pill">{t('statementMissingShort')}</span>}<DataOriginBadge origin={debt.balance_origin} /><LastUpdated timestamp={debt.last_manually_updated_at} /></div><div className="debt-dates"><span>{t('nextStatement')}: {formatCalendarDate(debt.next_statement_date, 'es-MX')}{debt.days_until_statement !== null && ` · ${debt.days_until_statement} ${t('daysRemaining')}`}</span><span>{t('nextPayment')}: {formatCalendarDate(debt.next_due_date, 'es-MX')}{debt.days_until_due !== null && ` · ${debt.days_until_due} ${t('daysRemaining')}`}</span></div></div>
  </article>;
}

function DebtTable({ debts }: { debts: Debt[] }) {
  const t = useTranslations('debts');
  const kindT = useTranslations('debts.kinds');
  return <div className="panel table-wrap"><table><thead><tr><th scope="col">{t('name')}</th><th scope="col">{t('kind')}</th><th scope="col">{t('currentBalance')}</th><th scope="col">{t('availableCredit')}</th><th scope="col">{t('nextPayment')}</th><th scope="col">{t('status')}</th></tr></thead><tbody>{debts.map((debt) => <tr key={debt.id}><td><Link href={`/debts/${debt.id}`} className="table-link">{debt.name}</Link><small className="table-subline">{debt.issuer?.name ?? '—'}{debt.last_four_digits ? ` · •••• ${debt.last_four_digits}` : ''}</small></td><td>{kindT(debt.kind)}</td><td className="amount"><MoneyText amount={debt.current_balance} currency={debt.currency} /></td><td className="amount"><MoneyText amount={debt.available_credit} currency={debt.currency} /></td><td>{formatCalendarDate(debt.next_due_date, 'es-MX')}</td><td>{debt.current_cycle && <CycleStatusBadge status={debt.current_cycle.status} />}</td></tr>)}</tbody></table></div>;
}

function DebtListSkeleton() {
  return <div className="debt-grid" aria-label="Cargando"><div className="panel debt-skeleton" /><div className="panel debt-skeleton" /></div>;
}

function DebtCardPages({ debts, page, onPage }: { debts: Debt[]; page: number; onPage: (page: number) => void }) {
  const t = useTranslations('debts');
  const totalPages = Math.max(1, Math.ceil(debts.length / CARDS_PER_PAGE));
  const current = Math.min(Math.max(1, page), totalPages);
  const visible = debts.slice((current - 1) * CARDS_PER_PAGE, current * CARDS_PER_PAGE);
  return <>
    <div className="debt-grid">{visible.map((debt) => <DebtCard key={debt.id} debt={debt} />)}</div>
    {totalPages > 1 && <nav className="pagination" aria-label={t('cardPagination')}>
      <button className="button secondary" type="button" disabled={current === 1} onClick={() => onPage(current - 1)}><ChevronLeft size={16} />{t('previous')}</button>
      <span aria-live="polite">{t('pageOf', { page: current, total: totalPages })}</span>
      <button className="button secondary" type="button" disabled={current === totalPages} onClick={() => onPage(current + 1)}>{t('next')}<ChevronRight size={16} /></button>
    </nav>}
  </>;
}

export function DebtsPage() {
  const t = useTranslations('debts');
  const [filters, setFilters] = useQueryStates({
    kind: parseAsString.withDefault('all'), status: parseAsString.withDefault('active'),
    cursor: parseAsString.withDefault(''), view: parseAsString.withDefault('cards'),
    search: parseAsString.withDefault(''), sort: parseAsString.withDefault('due'), direction: parseAsString.withDefault('asc'),
    page: parseAsInteger.withDefault(1),
  }, { history: 'push', shallow: true });
  // The input follows every key; the request waits until typing stops.
  const [searchTerm, setSearchTerm] = useState(filters.search);
  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(filters.search), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [filters.search]);
  const [showForm, setShowForm] = useState(false);
  const kindLabels: Record<DebtKind, string> = {
    credit_card: t('kinds.credit_card'), personal_loan: t('kinds.personal_loan'), auto_loan: t('kinds.auto_loan'),
    mortgage: t('kinds.mortgage'), other: t('kinds.other'),
  };
  const kind = isDebtKind(filters.kind) ? filters.kind : undefined;
  const status = isDebtStatus(filters.status) ? filters.status : undefined;
  const queryFilters: DebtFilters = {
    ...(kind ? { kind } : {}), ...(status ? { status } : {}), ...(filters.cursor ? { cursor: filters.cursor } : {}),
    ...(searchTerm ? { search: searchTerm } : {}), sort: filters.sort, direction: filters.direction === 'desc' ? 'desc' : 'asc',
  };
  const query = useDebts(queryFilters);

  function updateFilters(next: Partial<typeof filters>) {
    void setFilters({ ...next, cursor: '', page: 1 });
  }

  return <>
    <div className="page-heading"><div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><div className="page-actions"><button className="button" type="button" onClick={() => setShowForm(true)}><Plus size={17} />{t('newDebt')}</button></div></div>
    <DebtsSummaryPanel />
    <section className="debt-toolbar" aria-label={t('filters')}>
      <input aria-label={t('search')} placeholder={t('search')} value={filters.search} onChange={(event) => void setFilters({ search: event.target.value, cursor: '', page: 1 }, { history: 'replace', limitUrlUpdates: debounce(SEARCH_DELAY_MS) })} />
      <select aria-label={t('kind')} value={filters.kind} onChange={(event) => updateFilters({ kind: event.target.value })}><option value="all">{t('allKinds')}</option>{debtKinds.map((value) => <option value={value} key={value}>{kindLabels[value]}</option>)}</select>
      <select aria-label={t('status')} value={filters.status} onChange={(event) => updateFilters({ status: event.target.value })}><option value="all">{t('allStatuses')}</option>{debtStatuses.map((value) => <option value={value} key={value}>{t(value)}</option>)}</select>
      <select aria-label={t('sort')} value={filters.sort} onChange={(event) => updateFilters({ sort: event.target.value })}><option value="due">{t('sortDue')}</option><option value="name">{t('sortName')}</option><option value="balance">{t('sortBalance')}</option></select>
      <button className="button secondary sort-button" type="button" onClick={() => updateFilters({ direction: filters.direction === 'asc' ? 'desc' : 'asc' })} aria-label={filters.direction === 'asc' ? t('descending') : t('ascending')}>{filters.direction === 'asc' ? <ArrowDownAZ size={16} /> : <ArrowUpAZ size={16} />}</button>
      <div className="view-switch" role="group" aria-label={t('view')}><button type="button" aria-pressed={filters.view !== 'table'} onClick={() => setFilters({ view: 'cards' })}>{t('cardsView')}</button><button type="button" aria-pressed={filters.view === 'table'} onClick={() => setFilters({ view: 'table' })}>{t('tableView')}</button></div>
    </section>
    {query.isPending && <DebtListSkeleton />}
    {query.isError && <div className="panel error-state" role="alert"><p>{query.error instanceof AppError && query.error.status === 404 ? t('apiUnavailable') : t('loadError')}</p><button type="button" className="button secondary" onClick={() => void query.refetch()}><RefreshCw size={15} />{t('retry')}</button></div>}
    {query.isSuccess && query.data.items.length === 0 && <EmptyState title={filters.search || filters.kind !== 'all' ? t('noResults') : t('emptyTitle')} description={filters.search || filters.kind !== 'all' ? t('noResultsDescription') : t('emptyDescription')} action={<button className="button" type="button" onClick={() => setShowForm(true)}><Plus size={16} />{t('newDebt')}</button>} />}
    {query.isSuccess && query.data.items.length > 0 && (filters.view === 'table' ? <DebtTable debts={query.data.items} /> : <DebtCardPages debts={query.data.items} page={filters.page} onPage={(page) => void setFilters({ page })} />)}
    {query.isSuccess && <nav className="pagination" aria-label={t('pagination')}><span>{t('totalDebts', { total: query.data.total })}</span><button className="button secondary" type="button" disabled={!filters.cursor} onClick={() => updateFilters({ cursor: '' })}><ChevronLeft size={16} />{t('firstPage')}</button><button className="button secondary" type="button" disabled={!query.data.next_cursor} onClick={() => setFilters({ cursor: query.data.next_cursor ?? '', page: 1 })}>{t('next')}<ChevronRight size={16} /></button></nav>}
    {showForm && <DebtForm onClose={() => setShowForm(false)} />}
  </>;
}
