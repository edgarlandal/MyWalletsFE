'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Decimal from 'decimal.js';
import { ArrowLeft, Pencil, Plus, RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { useArchiveDebt, useDebtCommand, useDebtResources } from './query-hooks';
import { DebtForm, nextAttempt, type Attempt } from './debt-form';
import { CycleStatusBadge, DataOriginBadge, EstimateDisclaimer, LastUpdated } from './financial-components';
import { formatCalendarDate } from '@/shared/domain/calendar-date';
import { debtsModule } from '../module';
import type { PaymentInput, ReminderSettings, StatementInput } from '../application/contracts';
import type { DebtPayment } from '../application/contracts';
import { AppError } from '@/shared/domain/errors';
import { DateField } from '@/shared/presentation/date-field';
import { ModalDialog } from '@/shared/presentation/modal-dialog';
import { DebtActivePlans } from '@/modules/monthly-payments';
import { formatMoney } from '@/shared/domain/money';
import { MoneyText } from '@/shared/presentation/money-text';

// recharts is heavy and only loans with an amortization table use it.
const AmortizationChart = dynamic(() => import('./amortization-chart').then((module) => module.AmortizationChart), { ssr: false });

export type SourceAccount = { id: string; name: string };
export type QuickAmount = { label: string; amount: string };

/** Keys the amortization endpoint reports as missing, in the words of the debt form. */
const missingFieldLabels: Record<string, string> = {
  ordinary_rate: 'Tasa anual', term_months: 'Plazo en meses', original_amount: 'Monto original', monthly_payment: 'Pago mensual',
  start_date: 'Fecha de inicio', next_due_date: 'Próximo pago', amortization_method: 'Método de amortización',
};

const paymentKindLabels = { regular: 'regularPayment', extra: 'extraPayment', installment: 'installmentPayment', credit_apply: 'creditPayment' } as const satisfies Record<DebtPayment['kind'], string>;

type DetailAction = 'statement' | 'payment' | 'credit' | 'reminders' | null;
type MoneyWrite = 'payment' | 'credit';
type SendOnce = <T>(type: MoneyWrite, input: unknown, send: (key: string) => Promise<T>) => Promise<T>;
type ActionCommand =
  | { type: 'statement'; input: StatementInput }
  | { type: 'payment'; input: PaymentInput }
  | { type: 'credit'; input: { amount: string; cycleId: string } }
  | { type: 'reminders'; input: ReminderSettings };

function isPaymentKind(value: string): value is PaymentInput['kind'] {
  return value === 'regular' || value === 'extra';
}

function isDebtPayment(value: unknown): value is DebtPayment {
  return typeof value === 'object' && value !== null
    && 'overpayment_amount' in value && typeof value.overpayment_amount === 'string';
}

/** A failed section says so and offers a retry; it never passes for an empty one. */
function LoadState({ query, children }: { query: { data: unknown; isError: boolean; refetch: () => unknown }; children?: React.ReactNode }) {
  const t = useTranslations('debts');
  return <>
    {query.isError && <div className="error-state" role="alert"><p>{t('sectionError')}</p><button type="button" className="button secondary" onClick={() => void query.refetch()}><RefreshCw size={15} />{t('retry')}</button></div>}
    {query.data !== undefined ? children : !query.isError && <p className="muted" aria-busy="true">…</p>}
  </>;
}

function ActionDialog({ action, sendOnce, debtId, creditBalance, cycleId, settings, sourceAccounts, quickAmounts, onClose, onPayment }: { action: Exclude<DetailAction, null>; sendOnce: SendOnce; debtId: string; creditBalance: string; cycleId: string | null; settings: ReminderSettings | undefined; sourceAccounts: SourceAccount[]; quickAmounts: QuickAmount[]; onClose: () => void; onPayment: (payment: DebtPayment) => void }) {
  const t = useTranslations('debts');
  const command = useDebtCommand<ActionCommand, unknown>(debtId, async (payload) => {
    if (payload.type === 'statement') return debtsModule.saveStatement(debtId, cycleId ?? '', payload.input);
    if (payload.type === 'payment') return sendOnce(payload.type, payload.input, (key) => debtsModule.pay(debtId, payload.input, key));
    if (payload.type === 'credit') return sendOnce(payload.type, payload.input, (key) => debtsModule.applyCredit(debtId, payload.input.amount, payload.input.cycleId, key));
    return debtsModule.saveReminders(debtId, payload.input);
  });
  const [error, setError] = useState('');
  const title = action === 'statement' ? t('captureStatement') : action === 'payment' ? t('registerPayment') : action === 'credit' ? t('applyCredit') : t('reminders');
  // The submit names the action it performs, never a generic "Guardar deuda".
  const submitLabel = action === 'statement' ? t('saveStatement') : action === 'payment' ? t('registerPayment') : action === 'credit' ? t('applyCredit') : t('saveReminders');
  const amountRef = useRef<HTMLInputElement>(null);

  const fields = action === 'statement'
    ? [['statement_balance', t('statementBalance'), 'decimal'], ['minimum_payment', t('minimumPayment'), 'decimal'], ['no_interest_payment', t('noInterestPayment'), 'decimal']]
    : action === 'payment'
      ? [['amount', t('paymentAmount'), 'decimal'], ['paid_on', t('paymentDate'), 'date'], ['source_account_id', t('sourceAccount'), 'text'], ['note', t('paymentNote'), 'text']]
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
      if (action === 'statement') {
        await command.mutateAsync({ type: action, input: { statement_balance: String(data.get('statement_balance')), minimum_payment: String(data.get('minimum_payment')), no_interest_payment: String(data.get('no_interest_payment')) } });
        toast.success(t('statementSaved'));
      }
      else if (action === 'payment') {
        const kind = String(data.get('kind'));
        if (!isPaymentKind(kind)) throw new Error(t('errorPaymentKind'));
        const result = await command.mutateAsync({ type: action, input: { amount: String(data.get('amount')), paid_on: String(data.get('paid_on')), kind, source_account_id: String(data.get('source_account_id') ?? '') || null, note: String(data.get('note') ?? '') } });
        if (isDebtPayment(result)) {
          onPayment(result);
          toast.success(t('paymentSavedAmount', { amount: formatMoney(result.amount, 'MXN') }));
        } else toast.success(t('paymentSaved'));
      } else if (action === 'credit') {
        await command.mutateAsync({ type: action, input: { amount: String(data.get('amount')), cycleId: String(data.get('cycle_id')) } });
        toast.success(t('creditApplied'));
      } else {
        await command.mutateAsync({ type: action, input: { statement_reminder_enabled: data.has('statement_reminder_enabled'), payment_reminder_enabled: data.has('payment_reminder_enabled'), days_before: data.getAll('days_before').map(Number), high_utilization_threshold: String(data.get('high_utilization_threshold') ?? '') || null } });
        toast.success(t('remindersSaved'));
      }
      onClose();
    }
    catch (caught) { setError(caught instanceof AppError ? caught.message : t('loadError')); }
  }


  const actions = <div className="edit-actions"><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button><button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : submitLabel}</button></div>;
  return <ModalDialog labelledBy="debt-action-title" onClose={onClose}><div className="panel-head"><h2 id="debt-action-title">{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={t('cancel')}><X size={17} /></button></div>
    {action === 'payment' && <p className="muted">{t('paymentNotice')}</p>}
    {action === 'credit' && <p className="muted">{t('creditBalance')}: <MoneyText amount={creditBalance} currency="MXN" /></p>}
    {action === 'reminders' ? <form onSubmit={submit} className="edit-fields">
      {(['statement_reminder_enabled', 'payment_reminder_enabled'] as const).map((name) => <label key={name}><input type="checkbox" name={name} defaultChecked={settings?.[name] ?? false} /> {t(name)}</label>)}
      <fieldset><legend>{t('daysBefore')}</legend>{[7, 3, 1, 0].map((day) => <label key={day}><input type="checkbox" name="days_before" value={day} defaultChecked={settings?.days_before.includes(day) ?? false} /> {day}</label>)}</fieldset>
      <label>{t('utilizationThreshold')}<input name="high_utilization_threshold" inputMode="decimal" defaultValue={settings?.high_utilization_threshold ?? ''} /></label>
      {error && <p role="alert" className="form-error">{error}</p>}{actions}
    </form> : <form onSubmit={submit} className="edit-fields">
      {action === 'payment' && quickAmounts.length > 0 && <div className="quick-amounts" role="group" aria-label={t('quickAmounts')}>{quickAmounts.map((option) => <button key={option.label} type="button" className="quick-amount" onClick={() => { if (amountRef.current) { amountRef.current.value = option.amount; amountRef.current.focus(); } }}><span>{option.label}</span><strong><MoneyText amount={option.amount} /></strong></button>)}</div>}
      {action === 'credit' && <label>{t('currentCycle')}<select name="cycle_id" required defaultValue={cycleId ?? ''}><option value="">{t('selectCycle')}</option>{cycleId && <option value={cycleId}>{cycleId}</option>}</select></label>}
      {fields.map(([name = '', label = '', inputMode]) => inputMode === 'date'
        ? <DateField key={name} id={`debt-${name}`} name={name} label={label} value={dates[name] ?? null} error={dateErrors[name]}
          onChange={(value) => { setDates((current) => ({ ...current, [name]: value })); setDateErrors(({ [name]: _cleared, ...rest }) => rest); }} />
        : name === 'source_account_id'
          ? <label key={name}>{label}<select name={name} defaultValue=""><option value="">{t('noSourceAccount')}</option>{sourceAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
          : <label key={name}>{label}<input ref={action === 'payment' && name === 'amount' ? amountRef : undefined} name={name} type="text" inputMode={inputMode === 'decimal' ? 'decimal' : inputMode === 'number' ? 'numeric' : undefined} required={name !== 'note'} /></label>)}
      {action === 'payment' && <label>{t('paymentKind')}<select name="kind"><option value="regular">{t('regularPayment')}</option><option value="extra">{t('extraPayment')}</option></select></label>}
      {error && <p role="alert" className="form-error">{error}</p>}{actions}
    </form>}
  </ModalDialog>;
}

export function DebtDetailPage({ debtId, sourceAccounts = [] }: { debtId: string; sourceAccounts?: SourceAccount[] }) {
  const t = useTranslations('debts');
  const router = useRouter();
  const data = useDebtResources(debtId);
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<DetailAction>(null);
  const [voiding, setVoiding] = useState<string | null>(null);
  const [overpayment, setOverpayment] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);
  // Last unconfirmed attempt per kind of write. Lives here, not in the dialog: closing and reopening it after a failure must keep the key.
  const attempts = useRef<Partial<Record<MoneyWrite, Attempt>>>({});
  const sendOnce: SendOnce = async (type, input, send) => {
    const attempt = nextAttempt(attempts.current[type] ?? null, JSON.stringify(input));
    attempts.current[type] = attempt;
    const result = await send(attempt.key);
    delete attempts.current[type];
    return result;
  };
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
  const nextDue = calendar?.due_date ?? cycle?.due_date ?? debt.next_due_date;
  const quickAmounts: QuickAmount[] = ([
    [t('minimumPaymentShort'), cycle?.minimum_payment ?? null],
    [t('noInterestShort'), cycle?.remaining_no_interest ?? null],
    [isCard ? t('totalBalance') : t('monthlyPaymentShort'), isCard ? debt.current_balance : debt.monthly_payment],
  ] as const).filter((entry): entry is readonly [string, string] => entry[1] !== null && new Decimal(entry[1]).gt(0)).map(([label, amount]) => ({ label, amount }));
  return <>
    <div className="page-heading"><div><Link className="table-link" href="/debts"><ArrowLeft size={15} />{t('backToDebts')}</Link><h1>{debt.name}</h1><p>{debt.issuer?.name ?? ''}{debt.last_four_digits ? ` · •••• ${debt.last_four_digits}` : ''}</p></div><div className="page-actions"><button className="button secondary" onClick={() => setEditing(true)}><Pencil size={16} />{t('edit')}</button><button className="button" onClick={() => setAction('payment')}><Plus size={16} />{t('registerPayment')}</button><button className="button secondary" onClick={() => setArchiving(true)} disabled={debt.status === 'archived'}>{t('archive')}</button></div></div>
    {overpayment && <div className="panel estimate-disclaimer" role="status"><strong>{t('overpaid')}</strong><p>{t('creditBalance')}: <MoneyText amount={overpayment} currency={debt.currency} /></p></div>}
    <div className="debt-detail-grid">
      <section className="panel detail-hero" aria-labelledby="detail-balance-title">
        <div><h2 id="detail-balance-title">{t('currentBalance')}</h2><strong className="detail-amount"><MoneyText amount={debt.current_balance} currency={debt.currency} /></strong><div className="detail-meta"><DataOriginBadge origin={debt.balance_origin} /><LastUpdated timestamp={debt.last_manually_updated_at} /></div></div>
        <dl className="detail-facts">
          <div><dt>{t('nextPayment')}</dt><dd>{formatCalendarDate(nextDue)}</dd></div>
          {isCard ? <>
            <div><dt>{t('minimumPaymentShort')}</dt><dd><MoneyText amount={cycle?.minimum_payment ?? null} currency={debt.currency} /></dd></div>
            <div><dt>{t('noInterestShort')}</dt><dd><MoneyText amount={cycle?.remaining_no_interest ?? null} currency={debt.currency} /></dd></div>
          </> : <div><dt>{t('monthlyPaymentShort')}</dt><dd><MoneyText amount={debt.monthly_payment} currency={debt.currency} /></dd></div>}
        </dl>
        {isCard && <p className="detail-foot">{t('creditLimitShort')}: <MoneyText amount={debt.credit_limit} currency={debt.currency} /> · {t('availableCredit')}: <MoneyText amount={debt.available_credit} currency={debt.currency} /></p>}
      </section>
      <section className="panel detail-section"><div className="panel-head"><h2>{t('currentCycle')}</h2>{isCard && <button className="button secondary" onClick={() => setAction('statement')}>{t('captureStatement')}</button>}</div><LoadState query={data.cycle}>{cycle ? <><CycleStatusBadge status={cycle.status} /><dl className="detail-list">{([
        [t('statementDate'), cycle.statement_date, false], [t('dueDate'), cycle.due_date, false], [t('statementBalance'), cycle.statement_balance, true],
        [t('minimumPayment'), cycle.minimum_payment, true], [t('noInterestPayment'), cycle.no_interest_payment, true], [t('totalPaid'), cycle.total_paid, true],
        [t('remainingNoInterest'), cycle.remaining_no_interest, true],
      ] as const).map(([label, value, isMoney]) => <div key={label}><dt>{label}</dt><dd>{isMoney ? <MoneyText amount={value} currency={debt.currency} /> : formatCalendarDate(value)}</dd></div>)}</dl></> : <p>{t('statementMissing')}</p>}</LoadState></section>
    </div>
    <section className="panel detail-section"><h2>{t('cycleHistory')}</h2><LoadState query={data.cycles}>{data.cycles.data?.items.length ? <div className="table-wrap"><table><thead><tr><th>{t('statementDate')}</th><th>{t('dueDate')}</th><th>{t('status')}</th><th>{t('statementBalance')}</th></tr></thead><tbody>{data.cycles.data.items.map((item) => <tr key={item.id}><td>{formatCalendarDate(item.statement_date)}</td><td>{formatCalendarDate(item.due_date)}</td><td><CycleStatusBadge status={item.status} /></td><td><MoneyText amount={item.statement_balance} currency={debt.currency} /></td></tr>)}</tbody></table></div> : <p>{t('statementMissing')}</p>}</LoadState></section>
    {debt.credit_balance !== '0.00' && <section className="panel detail-section"><h2>{t('creditBalance')}</h2><p className="detail-amount"><MoneyText amount={debt.credit_balance} currency={debt.currency} /></p><button className="button secondary" onClick={() => setAction('credit')}>{t('applyCredit')}</button></section>}
    <section className="panel detail-section"><div className="panel-head"><h2>{t('paymentHistory')}</h2></div><LoadState query={data.payments}>{data.payments.data?.items.length ? <div className="table-wrap"><table><thead><tr><th>{t('paymentDate')}</th><th>{t('paymentAmount')}</th><th>{t('paymentKind')}</th><th>{t('status')}</th><th /></tr></thead><tbody>{data.payments.data.items.map((payment) => <tr key={payment.id} className={payment.status === 'voided' ? 'payment-voided' : ''}><td>{formatCalendarDate(payment.paid_on)}</td><td><MoneyText amount={payment.amount} currency={debt.currency} /></td><td>{t(paymentKindLabels[payment.kind])}</td><td>{t(payment.status === 'active' ? 'activePayment' : 'voided')}</td><td>{payment.status === 'active' && <button className="button secondary" onClick={() => setVoiding(payment.id)}>{t('voidPayment')}</button>}</td></tr>)}</tbody></table></div> : <p>{t('noPayments')}</p>}</LoadState></section>
    <section className="detail-section"><h2>{t('calendar')}</h2><LoadState query={data.calendar}>{calendar?.statement_date && <article className="panel calendar-item"><strong>{t('nextStatement')}</strong><span>{formatCalendarDate(calendar.statement_date)}</span></article>}{calendar?.due_date && <article className="panel calendar-item"><strong>{t('nextPayment')}</strong><span>{formatCalendarDate(calendar.due_date)}</span></article>}</LoadState></section>
    <DebtActivePlans debtId={debtId} />
    {!isCard && <section className="panel detail-section"><h2>{t('amortization')}</h2><LoadState query={data.amortization}>{data.amortization.data?.missing.length ? <><p>{t('missingAssumptions')}</p><ul>{data.amortization.data.missing.map((item) => <li key={item}>{missingFieldLabels[item] ?? item}</li>)}</ul><button className="button secondary" onClick={() => setEditing(true)}><Pencil size={15} />{t('completeData')}</button></> : <><EstimateDisclaimer />{data.amortization.data?.items.length ? <AmortizationChart items={data.amortization.data.items} currency={debt.currency} /> : null}{data.amortization.data?.items.map((item) => <p key={item.number}>{formatCalendarDate(item.due_date)} · <MoneyText amount={item.payment} currency={debt.currency} /></p>)}</>}</LoadState></section>}
    <section className="panel detail-section"><div className="panel-head"><h2>{t('reminders')}</h2><button className="button secondary" disabled={!data.reminders.isSuccess} onClick={() => setAction('reminders')}>{t('edit')}</button></div><LoadState query={data.reminders} /><p>{t('reminderSettingsHint')}</p></section>
    {editing && <DebtForm debt={debt} onClose={() => setEditing(false)} />}
    {action && <ActionDialog action={action} sendOnce={sendOnce} debtId={debtId} creditBalance={debt.credit_balance} cycleId={cycle?.id ?? null} settings={data.reminders.data} sourceAccounts={sourceAccounts} quickAmounts={quickAmounts} onClose={() => setAction(null)} onPayment={(payment) => { if (new Decimal(payment.overpayment_amount).gt(0)) setOverpayment(payment.overpayment_amount); }} />}
    {voiding && <ModalDialog role="alertdialog" labelledBy="void-payment-title" onClose={() => { setVoiding(null); setVoidReason(''); }}><h2 id="void-payment-title">{t('voidConfirm')}</h2><div className="edit-fields"><label>{t('voidReason')}<input value={voidReason} maxLength={240} required onChange={(event) => setVoidReason(event.target.value)} /></label></div>{voidPayment.isError && <p role="alert" className="form-error">{voidPayment.error instanceof AppError ? voidPayment.error.message : t('loadError')}</p>}<div className="edit-actions"><button className="button secondary" onClick={() => { setVoiding(null); setVoidReason(''); }}>{t('cancel')}</button><button className="button danger" disabled={voidPayment.isPending || !voidReason.trim()} onClick={() => voidPayment.mutate(voiding, { onSuccess: () => { setVoiding(null); setVoidReason(''); toast.success(t('paymentVoided')); } })}>{voidPayment.isPending ? t('saving') : t('voidPayment')}</button></div></ModalDialog>}
    {archiving && <ModalDialog role="alertdialog" labelledBy="archive-debt-title" onClose={() => setArchiving(false)}><h2 id="archive-debt-title">{t('archiveConfirm')}</h2><div className="edit-actions"><button className="button secondary" onClick={() => setArchiving(false)}>{t('cancel')}</button><button className="button danger" disabled={archiveDebt.isPending} onClick={() => archiveDebt.mutate(undefined, { onSuccess: () => { setArchiving(false); toast.success(t('debtArchived', { name: debt.name })); router.replace('/debts'); router.refresh(); } })}>{archiveDebt.isPending ? t('saving') : t('archive')}</button></div></ModalDialog>}
  </>;
}
