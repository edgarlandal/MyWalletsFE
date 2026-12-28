'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import Decimal from 'decimal.js';
import { Check, Landmark, Pencil, X } from 'lucide-react';
import type { Account } from '@/modules/finance/application/contracts';
import { financeClientModule } from '@/modules/finance/client-module';
import { MoneyText } from '@/shared/presentation/money-text';
import { Rate } from '@/shared/domain/rate';
import { useSendOnce } from '@/shared/presentation/use-send-once';

function createEditAccountSchema(messages: { nameRequired: string; productRequired: string; rateInvalid: string; balanceInvalid: string }) {
  return z.object({
    name: z.string().trim().min(1, messages.nameRequired).max(120),
    productType: z.string().trim().min(1, messages.productRequired).max(40),
    ratePercent: z.string().refine(
      (value) => /^\d+(\.\d{1,8})?$/.test(value) && new Decimal(value).lessThanOrEqualTo(100),
      messages.rateInvalid,
    ),
    balance: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, messages.balanceInvalid),
    rateType: z.enum(['nominal', 'effective']),
    status: z.enum(['active', 'archived']),
  });
}

type EditAccountValues = z.infer<ReturnType<typeof createEditAccountSchema>>;

function AccountEditForm({ account, onCancel }: { account: Account; onCancel: () => void }) {
  const router = useRouter();
  const t = useTranslations('accounts.edit');
  const sendOnce = useSendOnce();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const schema = createEditAccountSchema({
    nameRequired: t('nameRequired'),
    productRequired: t('productRequired'),
    rateInvalid: t('rateInvalid'),
    balanceInvalid: t('balanceInvalid'),
  });
  const form = useForm<EditAccountValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: account.name,
      productType: account.product_type,
      balance: new Decimal(account.balance).toFixed(2),
      ratePercent: Rate.fromApiString(account.annual_rate).toPercentString(8),
      rateType: account.rate_type === 'effective' ? 'effective' : 'nominal',
      status: account.is_archived ? 'archived' : 'active',
    },
  });

  async function submit(values: EditAccountValues) {
    setError(''); setSuccess('');
    try {
      await financeClientModule.updateAccount(account.id, {
        name: values.name,
        product_type: values.productType,
        annual_rate: Rate.fromPercentString(values.ratePercent).toApiString(),
        rate_type: values.rateType,
        is_archived: values.status === 'archived',
      });
      if (!new Decimal(values.balance).equals(account.balance)) {
        const input = { balance: values.balance, note: t('balanceAdjustmentNote') };
        // The starting balance is part of the attempt: the same target from another balance is a new adjustment.
        await sendOnce('adjustment', { ...input, from: account.balance }, (key) => financeClientModule.adjustBalance(account.id, input, key));
      }
      setSuccess(t('saved'));
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('saveError'));
    }
  }

  const id = `account-${account.id}`;
  return <form id={`edit-account-${account.id}`} className="account-edit-form" onSubmit={form.handleSubmit(submit)} noValidate>
    <div className="edit-form-heading"><h3>{t('title')}</h3><button type="button" className="icon-button" onClick={onCancel} aria-label={t('cancelEdit')}><X size={17} /></button></div>
    <p className="disclaimer">{t('balanceNote')}</p>
    <div className="edit-fields">
      <div className="field"><label htmlFor={`${id}-name`}>{t('name')}</label><input id={`${id}-name`} aria-describedby={form.formState.errors.name ? `${id}-name-error` : undefined} {...form.register('name')} />{form.formState.errors.name && <small id={`${id}-name-error`} className="form-error">{form.formState.errors.name.message}</small>}</div>
      <div className="field"><label htmlFor={`${id}-product`}>{t('productType')}</label><input id={`${id}-product`} aria-describedby={form.formState.errors.productType ? `${id}-product-error` : undefined} {...form.register('productType')} />{form.formState.errors.productType && <small id={`${id}-product-error`} className="form-error">{form.formState.errors.productType.message}</small>}</div>
      <div className="field"><label htmlFor={`${id}-balance`}>{t('balance', { currency: account.currency })}</label><input id={`${id}-balance`} inputMode="decimal" aria-describedby={form.formState.errors.balance ? `${id}-balance-error` : undefined} {...form.register('balance')} />{form.formState.errors.balance && <small id={`${id}-balance-error`} className="form-error">{form.formState.errors.balance.message}</small>}</div>
      <div className="field"><label htmlFor={`${id}-rate`}>{t('annualRate')}</label><input id={`${id}-rate`} inputMode="decimal" aria-describedby={form.formState.errors.ratePercent ? `${id}-rate-error` : `${id}-rate-help`} {...form.register('ratePercent')} /><small id={`${id}-rate-help`} className="muted">{t('rateHelp')}</small>{form.formState.errors.ratePercent && <small id={`${id}-rate-error`} className="form-error">{form.formState.errors.ratePercent.message}</small>}</div>
      <div className="field"><label htmlFor={`${id}-rate-type`}>{t('rateType')}</label><select id={`${id}-rate-type`} {...form.register('rateType')}><option value="nominal">{t('nominal')}</option><option value="effective">{t('effective')}</option></select></div>
      <div className="field"><label htmlFor={`${id}-status`}>{t('status')}</label><select id={`${id}-status`} {...form.register('status')}><option value="active">{t('active')}</option><option value="archived">{t('archived')}</option></select></div>
    </div>
    {error && <p role="alert" className="form-error">{error}</p>}
    {success && <p role="status" className="stat-note">{success}</p>}
    <div className="edit-actions"><button type="button" className="button secondary" onClick={onCancel}>{t('cancel')}</button><button className="button" disabled={form.formState.isSubmitting}><Check size={16} />{form.formState.isSubmitting ? t('saving') : t('save')}</button></div>
  </form>;
}

function AccountItem({ account }: { account: Account }) {
  const t = useTranslations('accounts.edit');
  const [editing, setEditing] = useState(false);
  const rateType = account.rate_type === 'effective' ? t('effective') : t('nominal');
  const rate = Rate.fromApiString(account.annual_rate).toPercentString(2);

  return <article className="account-item">
    <div className="account-row"><div className="account-name"><span className="account-icon"><Landmark size={17} /></span><span><strong>{account.name}</strong><small>{account.product_type} · {account.currency} · {t('rateLabel', { rate, type: rateType })}{account.is_archived ? ` · ${t('archived')}` : ''}</small></span></div><div className="account-actions"><span className="amount"><MoneyText amount={account.balance} currency={account.currency} /></span><button type="button" className="button secondary edit-trigger" onClick={() => setEditing((value) => !value)} aria-expanded={editing} aria-controls={`edit-account-${account.id}`}><Pencil size={15} />{t('action')}</button></div></div>
    {editing && <AccountEditForm account={account} onCancel={() => setEditing(false)} />}
  </article>;
}

export function AccountList({ accounts }: { accounts: Account[] }) {
  return <>{accounts.map((account) => <AccountItem key={account.id} account={account} />)}</>;
}
