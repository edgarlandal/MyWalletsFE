'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Decimal from 'decimal.js';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useFormatMoney } from '@/shared/presentation/money-text';
import { DateField } from '@/shared/presentation/date-field';
import { useSendOnce } from '@/shared/presentation/use-send-once';
import { YearMonth } from '../domain/value-objects/year-month';
import type { ChargeType, InterestMethod, Plan, PlanKind } from '../application/contracts';
import { monthlyPaymentsModule as mp } from '../module';
import { Field, isMoney, isPositiveMoney, splitApiError, today } from './form-helpers';
import { useDebtOptions, useMonthlyPaymentsCommand } from './hooks';
import { PlanSummary } from './plan-detail-page';

const KINDS: PlanKind[] = ['purchase', 'deferral', 'manual'];
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const isTerm = (value: string) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 120;

type Row = { key: number; month: string; amount: string };
type Command = { kind: 'purchase' | 'deferral' | 'manual'; body: Parameters<typeof mp.createPurchase>[0] | Parameters<typeof mp.createDeferral>[0] | Parameters<typeof mp.createManual>[0] };

/** Exported for tests: client checks mirror the API limits; the API stays the source of truth. */
export function validatePlan(kind: PlanKind, values: Record<string, string>, rows: Row[], withInterest: boolean, t: (key: string) => string) {
  const errors: Record<string, string> = {};
  if (!values.debt_id) errors.debt_id = t('debtRequired');
  const description = values.description?.trim() ?? '';
  if (!description || description.length > 120) errors.description = t('descriptionInvalid');
  if (kind !== 'manual') {
    if (!isTerm(values.term_months ?? '')) errors.term_months = t('termInvalid');
    if (values.first_month && !MONTH.test(values.first_month)) errors.first_month = t('monthInvalid');
  }
  if (kind === 'purchase') {
    if (!isPositiveMoney(values.total ?? '')) errors.total = t('amountInvalid');
    if (!values.purchase_date) errors.purchase_date = t('dateRequired');
    else if (values.purchase_date > today()) errors.purchase_date = t('futureDate');
    if (withInterest) {
      const rate = values.annual_rate ?? '';
      if (!isMoney(rate, 4) || new Decimal(rate).gt(500)) errors.annual_rate = t('rateInvalid');
    }
    if (values.first_month && values.purchase_date && values.first_month < values.purchase_date.slice(0, 7)) errors.first_month = t('firstMonthBeforePurchase');
  }
  if (kind === 'deferral') {
    if (!isPositiveMoney(values.principal ?? '')) errors.principal = t('amountInvalid');
    else if (values.debt_balance && new Decimal(values.principal ?? '0').gt(values.debt_balance)) errors.principal = t('principalTooHigh');
    if (!isMoney(values.charge_value ?? '', 4)) errors.charge_value = t('chargeInvalid');
  }
  if (kind === 'manual') {
    if (rows.length < 1 || rows.length > 120) errors.installments = t('rowsInvalid');
    rows.forEach((row, index) => {
      if (!MONTH.test(row.month)) errors[`installments.${index}.month`] = t('monthInvalid');
      if (!isPositiveMoney(row.amount)) errors[`installments.${index}.amount`] = t('amountInvalid');
    });
  }
  return errors;
}

export function NewPlanPage({ initialDebtId = '' }: { initialDebtId?: string }) {
  const t = useTranslations('monthlyPayments');
  const money = useFormatMoney();
  const debts = useDebtOptions();
  const [kind, setKind] = useState<PlanKind>('purchase');
  const [values, setValues] = useState<Record<string, string>>({ debt_id: initialDebtId, purchase_date: today(), charge_type: 'amount', method: 'french', annual_rate: '0' });
  const [withInterest, setWithInterest] = useState(false);
  const [rows, setRows] = useState<Row[]>([{ key: 0, month: YearMonth.current().next().toString(), amount: '' }]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<Plan | null>(null);
  const sendOnce = useSendOnce();
  const command = useMonthlyPaymentsCommand(({ kind: type, body }: Command) => sendOnce(type, body, (key) => type === 'purchase'
    ? mp.createPurchase(body as Parameters<typeof mp.createPurchase>[0], key)
    : type === 'deferral' ? mp.createDeferral(body as Parameters<typeof mp.createDeferral>[0], key) : mp.createManual(body as Parameters<typeof mp.createManual>[0], key)));
  const known = ['debt_id', 'description', 'total', 'term_months', 'purchase_date', 'annual_rate', 'method', 'first_month', 'principal', 'charge_type', 'charge_value', 'installments',
    ...rows.flatMap((_, index) => [`installments.${index}.month`, `installments.${index}.amount`])];
  const api = splitApiError(command.error, known, t('saveError'));
  const shown = { ...api.fields, ...errors };
  const debt = debts.data?.find((option) => option.id === values.debt_id);
  const set = (name: string) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [name]: event.target.value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (command.isPending) return;
    const next = validatePlan(kind, { ...values, debt_balance: debt?.current_balance ?? '' }, rows, withInterest, t);
    setErrors(next);
    if (Object.keys(next).length) return;
    const common = { debt_id: values.debt_id ?? '', description: (values.description ?? '').trim() };
    const firstMonth = values.first_month ? { first_month: values.first_month } : {};
    const term = Number(values.term_months);
    const payload: Command = kind === 'purchase'
      ? { kind, body: { ...common, total: (values.total ?? '').trim(), term_months: term, purchase_date: values.purchase_date ?? '', ...firstMonth,
        ...(withInterest && new Decimal(values.annual_rate ?? '0').gt(0) ? { annual_rate: (values.annual_rate ?? '').trim(), method: (values.method ?? 'french') as InterestMethod } : {}) } }
      : kind === 'deferral'
        ? { kind, body: { ...common, principal: (values.principal ?? '').trim(), term_months: term, charge_type: (values.charge_type ?? 'amount') as ChargeType, charge_value: (values.charge_value ?? '').trim(), ...firstMonth } }
        : { kind, body: { ...common, installments: rows.map((row) => ({ month: row.month, amount: row.amount.trim() })) } };
    command.mutate(payload, { onSuccess: setCreated });
  }

  if (created) return <>
    <div className="page-heading"><div><h1>{t('planCreated')}</h1><p>{created.description}</p></div><div className="page-actions"><Link className="button secondary" href="/monthly-payments">{t('backToMonths')}</Link><button type="button" className="button" onClick={() => { setCreated(null); command.reset(); }}>{t('newPlan')}</button></div></div>
    <PlanSummary plan={created} />
  </>;

  return <>
    <div className="page-heading"><div><Link className="table-link" href="/monthly-payments"><ArrowLeft size={15} />{t('backToMonths')}</Link><h1>{t('newPlan')}</h1></div></div>
    <form className="panel mp-plan-form" onSubmit={submit} noValidate>
      <div className="view-switch" role="tablist" aria-label={t('planKind')}>
        {KINDS.map((option) => <button key={option} type="button" role="tab" aria-selected={kind === option} onClick={() => { setKind(option); setErrors({}); command.reset(); }}>{t(`kinds.${option}`)}</button>)}
      </div>
      <p className="muted">{t(`kindHelp.${kind}`)}</p>
      <div className="edit-fields">
        <div className="field">
          <label htmlFor="mp-debt">{t('debt')}</label>
          <select id="mp-debt" value={values.debt_id} onChange={set('debt_id')} aria-invalid={shown.debt_id ? true : undefined} aria-describedby={shown.debt_id ? 'mp-debt-error' : undefined}>
            <option value="">{debts.isPending ? t('loading') : t('selectDebt')}</option>
            {debts.data?.map((option) => <option key={option.id} value={option.id}>{option.name}{option.last_four_digits ? ` · ${option.last_four_digits}` : ''}</option>)}
          </select>
          {debt && <small className="muted">{t('currentDebt', { amount: money(debt.current_balance, debt.currency) })}{debt.available_credit !== null ? ` · ${t('availableCredit', { amount: money(debt.available_credit, debt.currency) })}` : ''}</small>}
          {shown.debt_id && <small id="mp-debt-error" className="form-error">{shown.debt_id}</small>}
        </div>
        <Field id="mp-description" label={t('description')} maxLength={120} value={values.description ?? ''} onChange={set('description')} error={shown.description} />
        {kind === 'purchase' && <>
          <Field id="mp-total" label={t('purchaseTotal')} inputMode="decimal" value={values.total ?? ''} onChange={set('total')} error={shown.total} />
          <DateField id="mp-purchase-date" label={t('purchaseDate')} value={values.purchase_date ?? null} max={today()} error={shown.purchase_date} onChange={(value) => setValues((current) => ({ ...current, purchase_date: value ?? '' }))} />
        </>}
        {kind === 'deferral' && <Field id="mp-principal" label={t('principal')} inputMode="decimal" value={values.principal ?? ''} onChange={set('principal')} error={shown.principal}
          hint={debt ? t('principalMax', { amount: money(debt.current_balance, debt.currency) }) : undefined} />}
        {kind !== 'manual' && <>
          <Field id="mp-term" label={t('termMonths')} inputMode="numeric" value={values.term_months ?? ''} onChange={set('term_months')} error={shown.term_months} hint={t('termHint')} />
          <Field id="mp-first-month" label={t('firstMonth')} type="month" value={values.first_month ?? ''} onChange={set('first_month')} error={shown.first_month} hint={t(kind === 'purchase' ? 'firstMonthPurchaseHint' : 'firstMonthDeferralHint')} />
        </>}
        {kind === 'purchase' && <>
          <label className="checkbox-row"><input type="checkbox" role="switch" checked={withInterest} onChange={(event) => setWithInterest(event.target.checked)} /> {t('withInterest')}</label>
          {withInterest && <>
            <Field id="mp-rate" label={t('annualRate')} inputMode="decimal" value={values.annual_rate ?? ''} onChange={set('annual_rate')} error={shown.annual_rate} hint={t('rateHint')} />
            <div className="field"><label htmlFor="mp-method">{t('method')}</label><select id="mp-method" value={values.method} onChange={set('method')}><option value="french">{t('methods.french')}</option><option value="flat">{t('methods.flat')}</option></select>{shown.method && <small className="form-error">{shown.method}</small>}</div>
          </>}
        </>}
        {kind === 'deferral' && <>
          <div className="field"><label htmlFor="mp-charge-type">{t('chargeType')}</label><select id="mp-charge-type" value={values.charge_type} onChange={set('charge_type')}><option value="amount">{t('chargeTypes.amount')}</option><option value="percent">{t('chargeTypes.percent')}</option></select></div>
          <Field id="mp-charge-value" label={values.charge_type === 'percent' ? t('chargePercent') : t('chargeAmount')} inputMode="decimal" value={values.charge_value ?? ''} onChange={set('charge_value')} error={shown.charge_value} />
        </>}
      </div>
      {kind === 'manual' && <fieldset className="mp-rows">
        <legend>{t('rows')}</legend>
        {rows.map((row, index) => <div key={row.key} className="mp-row">
          <Field id={`mp-row-${row.key}-month`} label={t('rowMonth', { number: index + 1 })} type="month" value={row.month} error={shown[`installments.${index}.month`]}
            onChange={(event) => setRows((current) => current.map((item) => item.key === row.key ? { ...item, month: event.target.value } : item))} />
          <Field id={`mp-row-${row.key}-amount`} label={t('rowAmount', { number: index + 1 })} inputMode="decimal" value={row.amount} error={shown[`installments.${index}.amount`]}
            onChange={(event) => setRows((current) => current.map((item) => item.key === row.key ? { ...item, amount: event.target.value } : item))} />
          <button type="button" className="icon-button" disabled={rows.length === 1} aria-label={t('removeRow', { number: index + 1 })} onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}><Trash2 size={16} /></button>
        </div>)}
        <button type="button" className="button secondary" disabled={rows.length >= 120} onClick={() => setRows((current) => {
          const last = YearMonth.tryParse(current.at(-1)?.month);
          return [...current, { key: Math.max(...current.map((item) => item.key)) + 1, month: (last ?? YearMonth.current()).next().toString(), amount: current.at(-1)?.amount ?? '' }];
        })}><Plus size={15} />{t('addRow')}</button>
        {shown.installments && <small className="form-error">{shown.installments}</small>}
      </fieldset>}
      {api.general && <p role="alert" className="form-error">{api.general}</p>}
      <div className="edit-actions"><Link className="button secondary" href="/monthly-payments">{t('cancel')}</Link><button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('createPlan')}</button></div>
    </form>
  </>;
}
