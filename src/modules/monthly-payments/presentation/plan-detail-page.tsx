'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, Pencil, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { MoneyText } from '@/shared/presentation/money-text';
import { AppError } from '@/shared/domain/errors';
import { formatCalendarDate } from '@/shared/domain/calendar-date';
import { ModalDialog } from '@/shared/presentation/modal-dialog';
import type { Installment, Plan } from '../application/contracts';
import { monthlyPaymentsModule as mp } from '../module';
import { Field, isPositiveMoney, splitApiError } from './form-helpers';
import { useMonthlyPaymentsCommand, usePlan, usePlans } from './hooks';
import { InstallmentStatus, formatMonth } from './installment-status';
import { PaymentDialog, type PaymentTarget } from './payment-dialog';

const errorText = (error: unknown, fallback: string) => error instanceof AppError ? error.message : fallback;

function EditInstallmentDialog({ installment, onClose }: { installment: Installment; onClose: () => void }) {
  const t = useTranslations('monthlyPayments');
  const [month, setMonth] = useState(installment.month);
  const [amount, setAmount] = useState(installment.amount);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const command = useMonthlyPaymentsCommand((input: { month: string; amount: string }) => mp.updateInstallment(installment.id, input));
  const api = splitApiError(command.error, ['month', 'amount'], t('saveError'));
  const shown = { ...api.fields, ...errors };
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (command.isPending) return;
    const next: Record<string, string> = {};
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) next.month = t('monthInvalid');
    if (!isPositiveMoney(amount)) next.amount = t('amountInvalid');
    setErrors(next);
    if (Object.keys(next).length) return;
    command.mutate({ month, amount: amount.trim() }, { onSuccess: () => { toast.success(t('installmentUpdated')); onClose(); } });
  }
  return <ModalDialog labelledBy="mp-edit-title" onClose={onClose}>
    <div className="panel-head"><h2 id="mp-edit-title">{t('editInstallment', { number: installment.number })}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}><X size={17} /></button></div>
    <form className="edit-fields" onSubmit={submit} noValidate>
      <Field id="mp-edit-month" label={t('month')} type="month" value={month} onChange={(event) => setMonth(event.target.value)} error={shown.month} />
      <Field id="mp-edit-amount" label={t('amount')} inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} error={shown.amount} />
      {api.general && <p role="alert" className="form-error">{api.general}</p>}
      <div className="edit-actions"><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button><button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('save')}</button></div>
    </form>
  </ModalDialog>;
}

/** Plan facts and its installments; actions appear only where the API allows them. */
export function PlanSummary({ plan, actions = false }: { plan: Plan; actions?: boolean }) {
  const t = useTranslations('monthlyPayments');
  const [paying, setPaying] = useState<PaymentTarget | null>(null);
  const [editing, setEditing] = useState<Installment | null>(null);
  const unpay = useMonthlyPaymentsCommand((installmentId: string) => mp.unpayInstallment(installmentId));
  const open = actions && plan.status !== 'cancelled';
  return <>
    <section className="panel detail-section">
      <dl className="detail-list">
        <div><dt>{t('planKind')}</dt><dd>{t(`kinds.${plan.kind}`)}</dd></div>
        <div><dt>{t('status')}</dt><dd>{t(`statuses.${plan.status}`)}</dd></div>
        <div><dt>{t('principalShort')}</dt><dd><MoneyText amount={plan.principal} /></dd></div>
        {plan.kind !== 'manual' && <div><dt>{t('charge')}</dt><dd><MoneyText amount={plan.charge} /></dd></div>}
        <div><dt>{t('totalToPay')}</dt><dd><strong><MoneyText amount={plan.total_to_pay} /></strong></dd></div>
        <div><dt>{t('termMonths')}</dt><dd>{plan.term_months}</dd></div>
        <div><dt>{t('monthlyShare')}</dt><dd><MoneyText amount={plan.monthly_share} /></dd></div>
        {plan.purchase_date && <div><dt>{t('purchaseDate')}</dt><dd>{formatCalendarDate(plan.purchase_date)}</dd></div>}
        {plan.annual_rate && plan.method && <div><dt>{t('annualRate')}</dt><dd>{plan.annual_rate}% · {t(`methods.${plan.method}`)}</dd></div>}
        {plan.charge_type && <div><dt>{t('chargeType')}</dt><dd>{plan.charge_type === 'percent' ? `${plan.charge_value ?? '0'}%` : <MoneyText amount={plan.charge_value ?? '0'} />}</dd></div>}
      </dl>
    </section>
    <section className="panel table-wrap"><table>
      <caption className="sr-only">{t('installments')}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">{t('month')}</th><th scope="col">{t('amount')}</th><th scope="col">{t('status')}</th><th scope="col">{t('paidOn')}</th>{open && <th scope="col"><span className="sr-only">{t('actions')}</span></th>}</tr></thead>
      <tbody>{plan.installments.map((row) => <tr key={row.id}>
        <td>{row.number}/{plan.term_months}</td><td>{formatMonth(row.month)}</td><td className="amount"><MoneyText amount={row.amount} /></td>
        <td><InstallmentStatus installment={row} /></td><td>{formatCalendarDate(row.paid_on)}</td>
        {open && <td className="mp-row-actions">
          {row.status === 'pending' && <button type="button" className="button secondary" onClick={() => setPaying({ type: 'installment', installmentId: row.id, amount: row.amount, title: `${plan.description} ${row.number}/${plan.term_months}` })}>{t('markPaid')}</button>}
          {row.status === 'paid' && <button type="button" className="button secondary" disabled={unpay.isPending} onClick={() => unpay.mutate(row.id, { onSuccess: () => toast.success(t('unpaid')), onError: (error) => toast.error(errorText(error, t('saveError'))) })}>{t('unmark')}</button>}
          {plan.kind === 'manual' && row.status === 'pending' && <button type="button" className="icon-button" aria-label={t('editInstallment', { number: row.number })} onClick={() => setEditing(row)}><Pencil size={15} /></button>}
        </td>}
      </tr>)}</tbody>
    </table></section>
    {paying && <PaymentDialog target={paying} onClose={() => setPaying(null)} />}
    {editing && <EditInstallmentDialog installment={editing} onClose={() => setEditing(null)} />}
  </>;
}

export function PlanDetailPage({ planId }: { planId: string }) {
  const t = useTranslations('monthlyPayments');
  const router = useRouter();
  const query = usePlan(planId);
  const [confirming, setConfirming] = useState(false);
  const cancel = useMonthlyPaymentsCommand(() => mp.cancelPlan(planId));
  if (query.isPending) return <div className="panel debt-skeleton" aria-busy="true" />;
  if (query.isError) return <section className="panel error-state" role="alert"><p>{errorText(query.error, t('loadError'))}</p><button type="button" className="button secondary" onClick={() => void query.refetch()}><RefreshCw size={15} />{t('retry')}</button></section>;
  const plan = query.data;
  const hasPaid = plan.installments.some((row) => row.status === 'paid');
  return <>
    <div className="page-heading"><div><Link className="table-link" href="/monthly-payments"><ArrowLeft size={15} />{t('backToMonths')}</Link><h1>{plan.description}</h1><p><Link className="table-link" href={`/debts/${plan.debt_id}`}>{t('viewDebt')}</Link></p></div>
      {plan.status !== 'cancelled' && <div className="page-actions"><button type="button" className="button secondary" disabled={hasPaid} title={hasPaid ? t('cancelBlocked') : undefined} onClick={() => setConfirming(true)}>{t('cancelPlan')}</button></div>}</div>
    {hasPaid && plan.status !== 'cancelled' && <p className="muted">{t('cancelBlocked')}</p>}
    <PlanSummary plan={plan} actions />
    {confirming && <ModalDialog role="alertdialog" labelledBy="mp-cancel-title" onClose={() => setConfirming(false)}>
      <h2 id="mp-cancel-title">{t('cancelConfirm')}</h2>
      {cancel.isError && <p role="alert" className="form-error">{errorText(cancel.error, t('saveError'))}</p>}
      <div className="edit-actions"><button type="button" className="button secondary" onClick={() => setConfirming(false)}>{t('keepPlan')}</button>
        <button type="button" className="button danger" disabled={cancel.isPending} onClick={() => cancel.mutate(undefined, { onSuccess: () => { toast.success(t('planCancelled')); router.push('/monthly-payments'); } })}>{cancel.isPending ? t('saving') : t('cancelPlan')}</button></div>
    </ModalDialog>}
  </>;
}

/** Active plans of one debt, for the card/debt detail page. */
export function DebtActivePlans({ debtId }: { debtId: string }) {
  const t = useTranslations('monthlyPayments');
  const query = usePlans({ debt_id: debtId, status: 'active' });
  return <section className="panel detail-section">
    <div className="panel-head"><h2>{t('activePlans')}</h2><Link className="button secondary" href={`/monthly-payments/new?debt=${debtId}`}>{t('newPlan')}</Link></div>
    <p className="muted">{t('onlyHereNotice')}</p>
    {query.isError && <p role="alert" className="form-error">{errorText(query.error, t('loadError'))}</p>}
    {query.data && (query.data.length === 0 ? <p>{t('noActivePlans')}</p> : <ul className="mp-plan-list">{query.data.map((plan) => {
      const paid = plan.installments.filter((row) => row.status === 'paid').length;
      return <li key={plan.id}><Link className="table-link" href={`/monthly-payments/plans/${plan.id}`}>{plan.description}</Link> · {t(`kinds.${plan.kind}`)} · <MoneyText amount={plan.monthly_share} />/{t('monthShort')} · {paid}/{plan.term_months}</li>;
    })}</ul>)}
  </section>;
}

