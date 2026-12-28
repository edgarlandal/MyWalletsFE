'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import Decimal from 'decimal.js';
import type { Account } from '@/modules/finance/application/contracts';
import { financeClientModule } from '@/modules/finance/client-module';
import { DateField } from '@/shared/presentation/date-field';
import { useSendOnce } from '@/shared/presentation/use-send-once';

const transactionSchema = z.object({
  accountId: z.string().uuid('Selecciona una cuenta válida.'),
  kind: z.enum(['income', 'expense', 'interest', 'fee']),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Usa un monto con hasta dos decimales.').refine((value) => new Decimal(value).greaterThan(0), 'El monto debe ser mayor a cero.'),
  description: z.string().trim().min(1, 'Escribe una descripción.').max(240),
  category: z.string().max(80),
  effectiveDate: z.iso.date('Selecciona una fecha válida.'),
});

export function TransactionForm({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const sendOnce = useSendOnce();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const form = useForm<z.infer<typeof transactionSchema>>({
    resolver: zodResolver(transactionSchema),
    defaultValues: { accountId: accounts[0]?.id ?? '', kind: 'expense', amount: '', description: '', category: '', effectiveDate: new Date().toLocaleDateString('en-CA') },
  });

  async function submit(values: z.infer<typeof transactionSchema>) {
    setError(''); setSuccess('');
    try {
      const input = {
        account_id: values.accountId, kind: values.kind, amount: values.amount,
        description: values.description, category: values.category || null, effective_date: values.effectiveDate,
      };
      await sendOnce('transaction', input, (key) => financeClientModule.createTransaction(input, key));
      form.reset({ ...values, amount: '', description: '', category: '' });
      setSuccess('Movimiento guardado.');
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo guardar el movimiento.'); }
  }

  return <form className="panel" onSubmit={form.handleSubmit(submit)} noValidate>
    <div className="panel-head"><h2>Registrar movimiento</h2></div>
    {!accounts.length ? <div className="empty">Primero agrega una cuenta para poder asignar el movimiento.</div> : <>
      <div className="field"><label htmlFor="accountId">Cuenta</label><select id="accountId" aria-describedby={form.formState.errors.accountId ? 'transaction-account-error' : undefined} {...form.register('accountId')}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select>{form.formState.errors.accountId && <small id="transaction-account-error" className="form-error">{form.formState.errors.accountId.message}</small>}</div>
      <div className="field"><label htmlFor="kind">Tipo de movimiento</label><select id="kind" {...form.register('kind')}><option value="expense">Gasto</option><option value="income">Ingreso</option><option value="interest">Interés abonado</option><option value="fee">Comisión</option></select></div>
      <div className="field"><label htmlFor="amount">Monto (MXN)</label><input id="amount" inputMode="decimal" aria-describedby={form.formState.errors.amount ? 'transaction-amount-error' : undefined} {...form.register('amount')} />{form.formState.errors.amount && <small id="transaction-amount-error" className="form-error">{form.formState.errors.amount.message}</small>}</div>
      <div className="field"><label htmlFor="description">Descripción</label><input id="description" placeholder="Ej. Despensa" aria-describedby={form.formState.errors.description ? 'transaction-description-error' : undefined} {...form.register('description')} />{form.formState.errors.description && <small id="transaction-description-error" className="form-error">{form.formState.errors.description.message}</small>}</div>
      <div className="field"><label htmlFor="category">Categoría (opcional)</label><input id="category" placeholder="Ej. Hogar" {...form.register('category')} />{form.formState.errors.category && <small className="form-error">{form.formState.errors.category.message}</small>}</div>
      <Controller control={form.control} name="effectiveDate" render={({ field, fieldState }) => <DateField
        id="effectiveDate" label="Fecha del movimiento" ref={field.ref} value={field.value || null}
        onChange={(value) => field.onChange(value ?? '')} onBlur={field.onBlur} error={fieldState.error?.message}
      />} />
      {error && <p role="alert" className="form-error">{error}</p>}
      {success && <p role="status" className="stat-note">{success}</p>}
      <button className="button full-width" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Guardando…' : 'Guardar movimiento'}</button>
    </>}
  </form>;
}
