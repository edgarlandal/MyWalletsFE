'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Decimal from 'decimal.js';
import { ArrowLeft, Pencil, Plus, RefreshCw } from 'lucide-react';
import { useArchiveDebt, useDebtCommand, useDebtResources } from './query-hooks';
import { DebtForm } from './debt-form';
import { CycleStatusBadge, DataOriginBadge, DebtMoney, EstimateDisclaimer, LastUpdated } from './financial-components';
import { debtsModule } from '../module';
import type { InstallmentPlanInput, PaymentInput, ReminderSettings, StatementInput } from '../application/contracts';
import type { DebtPayment } from '../application/contracts';
import { AppError } from '@/shared/domain/errors';
import { DateField } from '@/shared/presentation/date-field';

type DetailAction = 'statement' | 'payment' | 'plan' | 'credit' | 'reminders' | null;
type ActionCommand =
  | { type: 'statement'; input: StatementInput }
  | { type: 'payment'; input: PaymentInput }
  | { type: 'plan'; input: InstallmentPlanInput }
  | { type: 'credit'; input: { amount: string; cycleId: string } }
  | { type: 'reminders'; input: ReminderSettings };

function isPaymentKind(value: string): value is PaymentInput['kind'] {
  return value === 'regular' || value === 'extra' || value === 'installment';
}

function isDebtPayment(value: unknown): value is DebtPayment {
  return typeof value === 'object' && value !== null
    && 'overpayment_amount' in value && typeof value.overpayment_amount === 'string';
}

function ActionDialog({ action, debtId, creditBalance, cycleId, settings, onClose, onPayment }: { action: Exclude<DetailAction, null>; debtId: string; creditBalance: string; cycleId: string | null; settings: ReminderSettings | undefined; onClose: () => void; onPayment: (payment: DebtPayment) => void }) {
  const t = useTranslations('debts');
  const command = useDebtCommand<ActionCommand, unknown>(debtId, async (payload) => {
    if (payload.type === 'statement') return debtsModule.saveStatement(debtId, cycleId ?? '', payload.input);
    if (payload.type === 'payment') return debtsModule.pay(debtId, payload.input, crypto.randomUUID());
    if (payload.type === 'plan') return debtsModule.addPlan(debtId, payload.input);
    if (payload.type === 'credit') return debtsModule.applyCredit(debtId, payload.input.amount, payload.input.cycleId);
    return debtsModule.saveReminders(debtId, payload.input);
  });
  const [error, setError] = useState('');
  const title = action === 'statement' ? t('captureStatement') : action === 'payment' ? t('registerPayment') : action === 'plan' ? t('addPlan') : action === 'credit' ? t('applyCredit') : t('reminders');

  const fields = action === 'statement'
    ? [['statement_balance', t('statementBalance'), 'decimal'], ['minimum_payment', t('minimumPayment'), 'decimal'], ['no_interest_payment', t('noInterestPayment'), 'decimal']]
    : action === 'payment'
      ? [['amount', t('paymentAmount'), 'decimal'], ['paid_on', t('paymentDate'), 'date'], ['source_account_id', t('sourceAccount'), 'text'], ['note', t('paymentNote'), 'text']]
      : action === 'plan'
        ? [['name', t('planName'), 'text'], ['original_amount', t('planAmount'), 'decimal'], ['installment_amount', t('planMonthly'), 'decimal'], ['term_months', t('planTerm'), 'number']]
        : action === 'credit' ? [['amount', t('creditAmount'), 'decimal']] : [];
  const [dates, setDates] = useState<Record<string, string | null>>({});
  const [dateErrors, setDateErrors] = useState<Record<string, string>>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    // Dates are buttons now, so the browser's `required` no longer blocks the submit: check them here.
    const missingDates = fields.filter(([name, , mode]) => mode === 'date' && name && !dates[name]).map(([name]) => String(name));
    if (missingDates.length) {
      setDateErrors(Object.fromEntries(missingDates.map((name) => [name, t('dateRequired')])));
      document.getElementById(`debt-${missingDates[0]}`)?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    try {
      if (action === 'statement') await command.mutateAsync({ type: action, input: { statement_balance: String(data.get('statement_balance')), minimum_payment: String(data.get('minimum_payment')), no_interest_payment: String(data.get('no_interest_payment')) } });
      else if (action === 'payment') {
        const kind = String(data.get('kind'));
        if (!isPaymentKind(kind)) throw new Error(t('errorPaymentKind'));
        const result = await command.mutateAsync({ type: action, input: { amount: String(data.get('amount')), paid_on: String(data.get('paid_on')), kind, source_account_id: String(data.get('source_account_id') ?? '') || null, note: String(data.get('note') ?? '') } });
        if (isDebtPayment(result)) onPayment(result);
      } else if (action === 'plan') await command.mutateAsync({ type: action, input: { name: String(data.get('name')), original_amount: String(data.get('original_amount')), installment_amount: String(data.get('installment_amount')), term_months: Number(data.get('term_months')) } });
      else if (action === 'credit') await command.mutateAsync({ type: action, input: { amount: String(data.get('amount')), cycleId: String(data.get('cycle_id')) } });
      else await command.mutateAsync({ type: action, input: { statement_reminder_enabled: data.has('statement_reminder_enabled'), payment_reminder_enabled: data.has('payment_reminder_enabled'), days_before: data.getAll('days_before').map(Number), high_utilization_threshold: String(data.get('high_utilization_threshold') ?? '') || null } });
      onClose();
    }
    catch (caught) { setError(caught instanceof AppError ? caught.message : t('loadError')); }
  }


  return <div className="dialog-backdrop" role="presentation"><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="debt-action-title"><div className="panel-head"><h2 id="debt-action-title">{title}</h2><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button></div>
    {action === 'payment' && <p className="muted">{t('paymentNotice')}</p>}
    {action === 'credit' && <p className="muted">{t('creditBalance')}: <DebtMoney amount={creditBalance} currency="MXN" /></p>}
    {action === 'reminders' ? <form onSubmit={submit} className="edit-fields">
      {(['statement_reminder_enabled', 'payment_reminder_enabled'] as const).map((name) => <label key={name}><input type="checkbox" name={name} defaultChecked={settings?.[name] ?? false} /> {t(name)}</label>)}
      <fieldset><legend>{t('daysBefore')}</legend>{[7, 3, 1, 0].map((day) => <label key={day}><input type="checkbox" name="days_before" value={day} defaultChecked={settings?.days_before.includes(day) ?? false} /> {day}</label>)}</fieldset>
      <label>{t('utilizationThreshold')}<input name="high_utilization_threshold" inputMode="decimal" defaultValue={settings?.high_utilization_threshold ?? ''} /></label>
      {error && <p role="alert" className="form-error">{error}</p>}<button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('save')}</button>
    </form> : <form onSubmit={submit} className="edit-fields">
      {action === 'credit' && <label>{t('currentCycle')}<select name="cycle_id" required defaultValue={cycleId ?? ''}><option value="">{t('selectCycle')}</option>{cycleId && <option value={cycleId}>{cycleId}</option>}</select></label>}
      {fields.map(([name = '', label = '', inputMode]) => inputMode === 'date'
        ? <DateField key={name} id={`debt-${name}`} name={name} label={label} value={dates[name] ?? null} error={dateErrors[name]}
          onChange={(value) => { setDates((current) => ({ ...current, [name]: value })); setDateErrors(({ [name]: _cleared, ...rest }) => rest); }} />
        : <label key={name}>{label}<input name={name} type="text" inputMode={inputMode === 'decimal' ? 'decimal' : undefined} required={name !== 'note' && name !== 'source_account_id'} /></label>)}
      {action === 'payment' && <label>{t('paymentKind')}<select name="kind"><option value="regular">{t('regularPayment')}</option><option value="extra">{t('extraPayment')}</option><option value="installment">{t('installmentPayment')}</option></select></label>}
      {error && <p role="alert" className="form-error">{error}</p>}<button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('save')}</button>
    </form>}
  </section></div>;
}

export function DebtDetailPage({ debtId }: { debtId: string }) {
  const t = useTranslations('debts');
  const router = useRouter();
  const data = useDebtResources(debtId);
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<DetailAction>(null);
  const [voiding, setVoiding] = useState<string | null>(null);
  const [overpayment, setOverpayment] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const voidPayment = useDebtCommand(debtId, (paymentId: string) => debtsModule.voidPayment(debtId, paymentId, voidReason.trim()));
  const archiveDebt = useArchiveDebt(debtId);
  const debt = data.debt.data;
  if (data.debt.isPending) return <div className="panel debt-skeleton" aria-busy="true" />;
  if (!debt || data.debt.isError) return <section className="panel error-state" role="alert"><h1>{t('notFound')}</h1><button className="button secondary" onClick={() => void data.debt.refetch()}><RefreshCw size={15} />{t('retry')}</button></section>;
  const cycle = data.cycle.data ?? debt.current_cycle;
  // The API keeps statements and installment plans for cards and amortization for loans only.
  const isCard = debt.kind === 'credit_card';
  const calendar = data.calendar.data;
  return <>
    <div className="page-heading"><div><Link className="table-link" href="/debts"><ArrowLeft size={15} />{t('backToDebts')}</Link><h1>{debt.name}</h1><p>{debt.issuer?.name ?? ''}{debt.last_four_digits ? ` · •••• ${debt.last_four_digits}` : ''}</p></div><div className="page-actions"><button className="button secondary" onClick={() => setEditing(true)}><Pencil size={16} />{t('edit')}</button><button className="button" onClick={() => setAction('payment')}><Plus size={16} />{t('registerPayment')}</button><button className="button secondary" onClick={() => setArchiving(true)} disabled={debt.status === 'archived'}>{t('archive')}</button></div></div>
    {overpayment && <div className="panel estimate-disclaimer" role="status"><strong>{t('overpaid')}</strong><p>{t('creditBalance')}: <DebtMoney amount={overpayment} currency={debt.currency} /></p></div>}
    <div className="debt-detail-grid">
      <section className="panel detail-section"><h2>{t('currentBalance')}</h2><strong className="detail-amount"><DebtMoney amount={debt.current_balance} currency={debt.currency} /></strong><div className="detail-meta"><DataOriginBadge origin={debt.balance_origin} /><LastUpdated timestamp={debt.last_manually_updated_at} /></div><p>{debt.revolving ? t('revolving') : t('installment')}</p><p>{t('creditLimitShort')}: <DebtMoney amount={debt.credit_limit} currency={debt.currency} /> · {t('availableCredit')}: <DebtMoney amount={debt.available_credit} currency={debt.currency} /></p></section>
      <section className="panel detail-section"><div className="panel-head"><h2>{t('currentCycle')}</h2>{isCard && <button className="button secondary" onClick={() => setAction('statement')}>{t('captureStatement')}</button>}</div>{cycle ? <><CycleStatusBadge status={cycle.status} /><dl className="detail-list">{([
        [t('statementDate'), cycle.statement_date, false], [t('dueDate'), cycle.due_date, false], [t('statementBalance'), cycle.statement_balance, true],
        [t('minimumPayment'), cycle.minimum_payment, true], [t('noInterestPayment'), cycle.no_interest_payment, true], [t('totalPaid'), cycle.total_paid, true],
        [t('remainingNoInterest'), cycle.remaining_no_interest, true],
      ] as const).map(([label, value, isMoney]) => <div key={label}><dt>{label}</dt><dd>{isMoney ? <DebtMoney amount={value} currency={debt.currency} /> : value ?? '—'}</dd></div>)}</dl></> : <p>{t('statementMissing')}</p>}</section>
    </div>
    <section className="panel detail-section"><h2>{t('cycleHistory')}</h2>{data.cycles.data?.items.length ? <div className="table-wrap"><table><thead><tr><th>{t('statementDate')}</th><th>{t('dueDate')}</th><th>{t('status')}</th><th>{t('statementBalance')}</th></tr></thead><tbody>{data.cycles.data.items.map((item) => <tr key={item.id}><td>{item.statement_date ?? '—'}</td><td>{item.due_date ?? '—'}</td><td><CycleStatusBadge status={item.status} /></td><td><DebtMoney amount={item.statement_balance} currency={debt.currency} /></td></tr>)}</tbody></table></div> : <p>{t('statementMissing')}</p>}</section>
    {debt.credit_balance !== '0.00' && <section className="panel detail-section"><h2>{t('creditBalance')}</h2><p className="detail-amount"><DebtMoney amount={debt.credit_balance} currency={debt.currency} /></p><button className="button secondary" onClick={() => setAction('credit')}>{t('applyCredit')}</button></section>}
    <section className="panel detail-section"><div className="panel-head"><h2>{t('paymentHistory')}</h2></div>{data.payments.data?.items.length ? <div className="table-wrap"><table><thead><tr><th>{t('paymentDate')}</th><th>{t('paymentAmount')}</th><th>{t('paymentKind')}</th><th>{t('status')}</th><th /></tr></thead><tbody>{data.payments.data.items.map((payment) => <tr key={payment.id} className={payment.status === 'voided' ? 'payment-voided' : ''}><td>{payment.paid_on}</td><td><DebtMoney amount={payment.amount} currency={debt.currency} /></td><td>{t(payment.kind === 'regular' ? 'regularPayment' : payment.kind === 'extra' ? 'extraPayment' : 'installmentPayment')}</td><td>{t(payment.status === 'active' ? 'activePayment' : 'voided')}</td><td>{payment.status === 'active' && <button className="button secondary" onClick={() => setVoiding(payment.id)}>{t('voidPayment')}</button>}</td></tr>)}</tbody></table></div> : <p>{t('noPayments')}</p>}</section>
    <section className="detail-section"><h2>{t('calendar')}</h2>{calendar?.statement_date && <article className="panel calendar-item"><strong>{t('nextStatement')}</strong><span>{calendar.statement_date}</span></article>}{calendar?.due_date && <article className="panel calendar-item"><strong>{t('nextPayment')}</strong><span>{calendar.due_date}</span></article>}</section>
    {isCard && <section className="panel detail-section"><div className="panel-head"><h2>{t('plans')}</h2><button className="button secondary" onClick={() => setAction('plan')}>{t('addPlan')}</button></div>{data.plans.data?.length ? data.plans.data.map((plan) => <p key={plan.id}>{plan.name} · <DebtMoney amount={plan.installment_amount} currency={debt.currency} /> · {plan.payments_made}/{plan.term_months}</p>) : <p>{t('noPlans')}</p>}</section>}
    {!isCard && <section className="panel detail-section"><h2>{t('amortization')}</h2>{data.amortization.data?.missing.length ? <><p>{t('missingAssumptions')}</p><ul>{data.amortization.data.missing.map((item) => <li key={item}>{item}</li>)}</ul></> : <><EstimateDisclaimer />{data.amortization.data?.items.map((item) => <p key={item.number}>{item.due_date} · <DebtMoney amount={item.payment} currency={debt.currency} /></p>)}</>}</section>}
    <section className="panel detail-section"><div className="panel-head"><h2>{t('reminders')}</h2><button className="button secondary" onClick={() => setAction('reminders')}>{t('edit')}</button></div><p>{t('reminderSettingsHint')}</p></section>
    {editing && <DebtForm debt={debt} onClose={() => setEditing(false)} />}
    {action && <ActionDialog action={action} debtId={debtId} creditBalance={debt.credit_balance} cycleId={cycle?.id ?? null} settings={data.reminders.data} onClose={() => setAction(null)} onPayment={(payment) => { if (new Decimal(payment.overpayment_amount).gt(0)) setOverpayment(payment.overpayment_amount); }} />}
    {voiding && <div className="dialog-backdrop" role="presentation"><section className="dialog-card" role="alertdialog" aria-modal="true" aria-labelledby="void-payment-title"><h2 id="void-payment-title">{t('voidConfirm')}</h2><div className="edit-fields"><label>{t('voidReason')}<input value={voidReason} maxLength={240} required onChange={(event) => setVoidReason(event.target.value)} /></label></div>{voidPayment.isError && <p role="alert" className="form-error">{voidPayment.error instanceof AppError ? voidPayment.error.message : t('loadError')}</p>}<div className="edit-actions"><button className="button secondary" onClick={() => { setVoiding(null); setVoidReason(''); }}>{t('cancel')}</button><button className="button danger" disabled={voidPayment.isPending || !voidReason.trim()} onClick={() => voidPayment.mutate(voiding, { onSuccess: () => { setVoiding(null); setVoidReason(''); } })}>{voidPayment.isPending ? t('saving') : t('voidPayment')}</button></div></section></div>}
    {archiving && <div className="dialog-backdrop" role="presentation"><section className="dialog-card" role="alertdialog" aria-modal="true" aria-labelledby="archive-debt-title"><h2 id="archive-debt-title">{t('archiveConfirm')}</h2><div className="edit-actions"><button className="button secondary" onClick={() => setArchiving(false)}>{t('cancel')}</button><button className="button danger" disabled={archiveDebt.isPending} onClick={() => archiveDebt.mutate(undefined, { onSuccess: () => { setArchiving(false); router.replace('/debts'); router.refresh(); } })}>{archiveDebt.isPending ? t('saving') : t('archive')}</button></div></section></div>}
  </>;
}
