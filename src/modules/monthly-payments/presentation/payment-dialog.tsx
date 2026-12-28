'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { MoneyText, useFormatMoney } from '@/shared/presentation/money-text';
import { DateField } from '@/shared/presentation/date-field';
import { ModalDialog } from '@/shared/presentation/modal-dialog';
import { monthlyPaymentsModule as mp } from '../module';
import { Field, isPositiveMoney, splitApiError, today } from './form-helpers';
import { useMonthlyPaymentsCommand, useSourceAccounts } from './hooks';
import { formatMonth } from './installment-status';

export type PaymentTarget =
  | { type: 'installment'; installmentId: string; amount: string; title: string }
  | { type: 'month'; debtId: string; debtName: string; month: string; pending: string };

type Submit = { paid_on: string; amount?: string; source_account_id?: string };

/** Pays one installment (amount editable) or every pending installment of a debt in a month (one account charge). */
export function PaymentDialog({ target, onClose }: { target: PaymentTarget; onClose: () => void }) {
  const t = useTranslations('monthlyPayments');
  const money = useFormatMoney();
  const accounts = useSourceAccounts();
  const [paidOn, setPaidOn] = useState<string | null>(today());
  const [amount, setAmount] = useState(target.type === 'installment' ? target.amount : '');
  const [fromAccount, setFromAccount] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const command = useMonthlyPaymentsCommand((input: Submit): Promise<unknown> => target.type === 'installment'
    ? mp.payInstallment(target.installmentId, input)
    : mp.payMonth(target.debtId, target.month, input));
  const api = splitApiError(command.error, ['paid_on', 'amount', 'source_account_id'], t('saveError'));
  const shown = { ...api.fields, ...errors };

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (command.isPending) return;
    const next: Record<string, string> = {};
    if (!paidOn) next.paid_on = t('dateRequired');
    else if (paidOn > today()) next.paid_on = t('futureDate');
    if (target.type === 'installment' && !isPositiveMoney(amount)) next.amount = t('amountInvalid');
    if (fromAccount && !accountId) next.source_account_id = t('accountRequired');
    setErrors(next);
    if (Object.keys(next).length || !paidOn) return;
    const input: Submit = { paid_on: paidOn };
    if (target.type === 'installment') input.amount = amount.trim();
    if (fromAccount) input.source_account_id = accountId;
    command.mutate(input, { onSuccess: () => { toast.success(t('paymentSaved')); onClose(); } });
  }

  const title = target.type === 'installment' ? t('payInstallmentTitle', { name: target.title }) : t('payMonthTitle', { name: target.debtName, month: formatMonth(target.month) });
  return <ModalDialog labelledBy="mp-pay-title" onClose={onClose}>
    <div className="panel-head"><h2 id="mp-pay-title">{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}><X size={17} /></button></div>
    <p className="muted">{t('paymentNotice')}</p>
    {target.type === 'month' && <p>{t('monthPending')}: <strong><MoneyText amount={target.pending} /></strong></p>}
    <form className="edit-fields" onSubmit={submit} noValidate>
      <DateField id="mp-paid-on" label={t('paidOn')} value={paidOn} max={today()} error={shown.paid_on} onChange={(value) => setPaidOn(value)} />
      {target.type === 'installment' && <Field id="mp-amount" label={t('amount')} inputMode="decimal" value={amount} error={shown.amount} onChange={(event) => setAmount(event.target.value)} />}
      <label className="checkbox-row"><input type="checkbox" checked={fromAccount} onChange={(event) => setFromAccount(event.target.checked)} /> {t('payFromAccount')}</label>
      {!fromAccount && <p className="muted">{t('payFromAccountOff')}</p>}
      {fromAccount && <div className="field">
        <label htmlFor="mp-account">{t('sourceAccount')}</label>
        <select id="mp-account" value={accountId} aria-invalid={shown.source_account_id ? true : undefined} aria-describedby={shown.source_account_id ? 'mp-account-error' : undefined} onChange={(event) => setAccountId(event.target.value)}>
          <option value="">{accounts.isPending ? t('loading') : t('selectAccount')}</option>
          {accounts.data?.map((account) => <option key={account.id} value={account.id}>{account.name} · {money(account.balance, account.currency)}</option>)}
        </select>
        {accounts.isError && <small className="form-error">{t('accountsError')}</small>}
        {shown.source_account_id && <small id="mp-account-error" className="form-error">{shown.source_account_id}</small>}
      </div>}
      {api.general && <p role="alert" className="form-error">{api.general}</p>}
      <div className="edit-actions"><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button><button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('markPaid')}</button></div>
    </form>
  </ModalDialog>;
}
