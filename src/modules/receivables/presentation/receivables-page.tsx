'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Decimal from 'decimal.js';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { MoneyText, useFormatMoney } from '@/shared/presentation/money-text';
import { AppError } from '@/shared/domain/errors';
import { ModalDialog } from '@/shared/presentation/modal-dialog';
import { Field, isPositiveMoney, splitApiError } from '@/shared/presentation/form-helpers';
import { useSendOnce, type SendOnce } from '@/shared/presentation/use-send-once';
import type { Receivable, ReceivableInput } from '../application/contracts';
import { receivablesModule as rm } from '../module';

/** Every write refetches GET /receivables: remaining and total_pending always come from the API. */
function useReceivablesCommand<TInput, TOutput>(command: (input: TInput) => Promise<TOutput>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: command, onSuccess: () => client.invalidateQueries({ queryKey: rm.keys.all }) });
}

const errorText = (error: unknown, fallback: string) => error instanceof AppError ? error.message : fallback;

/** "Debo − Me deben = Neto": the only money math in this module, done with Decimal. */
export function netPosition(owed: string, owedToMe: string) {
  const net = new Decimal(owed).minus(owedToMe);
  return { amount: net.abs().toFixed(2), inFavor: net.isNegative() };
}

function Totals({ totalPending }: { totalPending: string }) {
  const t = useTranslations('receivables');
  const money = useFormatMoney();
  const debt = useQuery({ queryKey: rm.keys.totalDebt, queryFn: () => rm.totalDebt(), staleTime: 15_000 });
  const net = debt.data === undefined ? null : netPosition(debt.data, totalPending);
  const pending = debt.isPending ? '…' : '—';
  return <section className="stat-grid receivables-stats" aria-label={t('totals')}>
    <div className="stat"><span className="stat-label">{t('iOwe')}</span><div className="stat-value">{debt.data === undefined ? pending : money(debt.data)}</div>
      {debt.isError && <div className="stat-note form-error">{t('debtError')}</div>}</div>
    <div className="stat"><span className="stat-label">{t('owedToMe')}</span><div className="stat-value"><MoneyText amount={totalPending} /></div></div>
    <div className="stat"><span className="stat-label">{t('net')}</span><div className="stat-value">{net ? money(net.amount) : pending}</div>
      {net && <div className="stat-note">{net.inFavor ? t('inFavor') : t('netNote')}</div>}</div>
  </section>;
}

function AddDialog({ sendOnce, onClose }: { sendOnce: SendOnce; onClose: () => void }) {
  const t = useTranslations('receivables');
  const [debtor, setDebtor] = useState('');
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const command = useReceivablesCommand((input: ReceivableInput) => sendOnce('create', input, (key) => rm.create(input, key)));
  const api = splitApiError(command.error, ['debtor', 'reason', 'amount'], t('saveError'));
  const shown = { ...api.fields, ...errors };

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (command.isPending) return;
    const next: Record<string, string> = {};
    if (!debtor.trim()) next.debtor = t('debtorRequired');
    else if (debtor.trim().length > 120) next.debtor = t('debtorTooLong');
    if (reason.trim().length > 255) next.reason = t('reasonTooLong');
    if (!isPositiveMoney(amount)) next.amount = t('amountInvalid');
    setErrors(next);
    if (Object.keys(next).length) return;
    command.mutate({ debtor: debtor.trim(), amount: amount.trim(), ...(reason.trim() ? { reason: reason.trim() } : {}) },
      { onSuccess: () => { toast.success(t('created')); onClose(); } });
  }

  return <ModalDialog labelledBy="rcv-add-title" onClose={onClose}>
    <div className="panel-head"><h2 id="rcv-add-title">{t('addTitle')}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}><X size={17} /></button></div>
    <form className="edit-fields" onSubmit={submit} noValidate>
      <Field id="rcv-debtor" label={t('debtor')} value={debtor} maxLength={120} error={shown.debtor} onChange={(event) => setDebtor(event.target.value)} />
      <Field id="rcv-reason" label={t('reasonOptional')} value={reason} maxLength={255} error={shown.reason} onChange={(event) => setReason(event.target.value)} />
      <Field id="rcv-amount" label={t('amount')} inputMode="decimal" value={amount} error={shown.amount} onChange={(event) => setAmount(event.target.value)} />
      {api.general && <p role="alert" className="form-error">{api.general}</p>}
      <div className="edit-actions"><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button><button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('add')}</button></div>
    </form>
  </ModalDialog>;
}

function PayDialog({ receivable, sendOnce, onClose }: { receivable: Receivable; sendOnce: SendOnce; onClose: () => void }) {
  const t = useTranslations('receivables');
  const money = useFormatMoney();
  const [amount, setAmount] = useState(receivable.remaining);
  const [error, setError] = useState('');
  // remaining is part of the attempt: once the list shows the lost payment did arrive, the same amount is a new payment.
  const command = useReceivablesCommand((value: string) => sendOnce(`pay:${receivable.id}`, { amount: value, remaining: receivable.remaining },
    (key) => rm.pay(receivable.id, { amount: value }, key)));
  const api = splitApiError(command.error, ['amount'], t('saveError'));
  const shown = error || api.fields.amount;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (command.isPending) return;
    const next = !isPositiveMoney(amount) ? t('amountInvalid')
      : new Decimal(amount.trim()).gt(receivable.remaining) ? t('exceedsRemaining', { remaining: money(receivable.remaining) }) : '';
    setError(next);
    if (next) return;
    command.mutate(amount.trim(), { onSuccess: () => { toast.success(t('paymentSaved')); onClose(); } });
  }

  return <ModalDialog labelledBy="rcv-pay-title" onClose={onClose}>
    <div className="panel-head"><h2 id="rcv-pay-title">{t('payTitle', { name: receivable.debtor })}</h2><button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}><X size={17} /></button></div>
    <p>{t('remaining')}: <strong><MoneyText amount={receivable.remaining} /></strong></p>
    <form className="edit-fields" onSubmit={submit} noValidate>
      <Field id="rcv-pay-amount" label={t('amount')} inputMode="decimal" value={amount} error={shown} onChange={(event) => setAmount(event.target.value)} />
      {api.general && <p role="alert" className="form-error">{api.general}</p>}
      <div className="edit-actions"><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button><button className="button" disabled={command.isPending}>{command.isPending ? t('saving') : t('pay')}</button></div>
    </form>
  </ModalDialog>;
}

function DeleteDialog({ receivable, onClose }: { receivable: Receivable; onClose: () => void }) {
  const t = useTranslations('receivables');
  const command = useReceivablesCommand(() => rm.remove(receivable.id));
  return <ModalDialog role="alertdialog" labelledBy="rcv-delete-title" onClose={onClose}>
    <h2 id="rcv-delete-title">{t('deleteConfirm')}</h2>
    <p className="muted">{receivable.debtor} · <MoneyText amount={receivable.amount} /></p>
    {command.isError && <p role="alert" className="form-error">{errorText(command.error, t('saveError'))}</p>}
    <div className="edit-actions"><button type="button" className="button secondary" onClick={onClose}>{t('cancel')}</button>
      <button type="button" className="button danger" disabled={command.isPending} onClick={() => command.mutate(undefined, { onSuccess: () => { toast.success(t('deleted')); onClose(); } })}>{command.isPending ? t('saving') : t('delete')}</button></div>
  </ModalDialog>;
}

export function ReceivablesPage() {
  const t = useTranslations('receivables');
  const list = useQuery({ queryKey: rm.keys.all, queryFn: () => rm.list(), staleTime: 15_000 });
  const sendOnce = useSendOnce();
  const [hideSettled, setHideSettled] = useState(true);
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<Receivable | null>(null);
  const [deleting, setDeleting] = useState<Receivable | null>(null);
  const rows = (list.data?.items ?? []).filter((item) => !(hideSettled && item.settled));
  const addButton = <button type="button" className="button" onClick={() => setAdding(true)}><Plus size={17} />{t('add')}</button>;

  return <>
    <div className="page-heading"><div><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><div className="page-actions">{addButton}</div></div>
    {list.isPending && <div className="panel debt-skeleton" aria-busy="true" />}
    {list.isError && <section className="panel error-state" role="alert"><p>{errorText(list.error, t('loadError'))}</p><button type="button" className="button secondary" onClick={() => void list.refetch()}><RefreshCw size={15} />{t('retry')}</button></section>}
    {list.data && <>
      <Totals totalPending={list.data.total_pending} />
      {list.data.items.length === 0 ? <section className="empty-state"><h2>{t('empty')}</h2>{addButton}</section> : <>
        <label className="checkbox-row receivables-filter"><input type="checkbox" checked={hideSettled} onChange={(event) => setHideSettled(event.target.checked)} /> {t('hideSettled')}</label>
        {rows.length === 0 ? <p className="muted">{t('allSettled')}</p> : <div className="panel table-wrap"><table>
          <thead><tr><th scope="col">{t('debtor')}</th><th scope="col">{t('reason')}</th><th scope="col" className="amount">{t('amount')}</th><th scope="col" className="amount">{t('paid')}</th><th scope="col" className="amount">{t('remaining')}</th><th scope="col"><span className="sr-only">{t('actions')}</span></th></tr></thead>
          <tbody>{rows.map((item) => <tr key={item.id} className={item.settled ? 'receivable-settled' : undefined}>
            <td>{item.debtor}</td>
            <td>{item.reason ?? '—'}</td>
            <td className="amount"><MoneyText amount={item.amount} /></td>
            <td className="amount"><MoneyText amount={item.paid_amount} /></td>
            <td className="amount">{item.settled ? <span className="pill">{t('settled')}</span> : <MoneyText amount={item.remaining} />}</td>
            <td><div className="receivable-actions">
              {!item.settled && <button type="button" className="button secondary" onClick={() => setPaying(item)}>{t('pay')}</button>}
              <button type="button" className="icon-button" onClick={() => setDeleting(item)} aria-label={t('deleteLabel', { name: item.debtor })}><Trash2 size={16} /></button>
            </div></td>
          </tr>)}</tbody>
        </table></div>}
      </>}
    </>}
    {adding && <AddDialog sendOnce={sendOnce} onClose={() => setAdding(false)} />}
    {paying && <PayDialog receivable={paying} sendOnce={sendOnce} onClose={() => setPaying(null)} />}
    {deleting && <DeleteDialog receivable={deleting} onClose={() => setDeleting(null)} />}
  </>;
}
