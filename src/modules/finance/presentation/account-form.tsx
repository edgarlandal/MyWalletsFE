'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { financeClientModule } from '@/modules/finance/client-module';
import { Rate } from '@/shared/domain/rate';
import { useSendOnce } from '@/shared/presentation/use-send-once';

const accountSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre.').max(120),
  productType: z.string().min(1),
  balance: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Usa un monto con hasta dos decimales.'),
  rate: z.string().regex(/^\d+(\.\d{1,4})?$/, 'Escribe una tasa válida.'),
  rateType: z.enum(['nominal', 'effective']),
});

export function AccountForm() {
  const router = useRouter();
  const sendOnce = useSendOnce();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const form = useForm<z.infer<typeof accountSchema>>({ resolver: zodResolver(accountSchema), defaultValues: { name: '', productType: 'checking', balance: '0.00', rate: '0', rateType: 'nominal' } });

  async function submit(values: z.infer<typeof accountSchema>) {
    setError(''); setSuccess('');
    try {
      const annualRate = Rate.fromPercentString(values.rate).toApiString();
      const input = {
        name: values.name, product_type: values.productType, opening_balance: values.balance,
        annual_rate: annualRate, rate_type: values.rateType,
      };
      await sendOnce('account', input, (key) => financeClientModule.createAccount(input, key));
      form.reset();
      setSuccess('Cuenta guardada.');
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No se pudo guardar la cuenta.'); }
  }

  return <form className="panel" onSubmit={form.handleSubmit(submit)} noValidate>
    <div className="panel-head"><h2>Agregar cuenta</h2></div>
    <div className="field"><label htmlFor="name">Nombre o alias</label><input id="name" placeholder="Ej. Ahorro principal" aria-describedby={form.formState.errors.name ? 'account-name-error' : undefined} {...form.register('name')} />{form.formState.errors.name && <small id="account-name-error" className="form-error">{form.formState.errors.name.message}</small>}</div>
    <div className="field"><label htmlFor="productType">Tipo de cuenta</label><select id="productType" {...form.register('productType')}><option value="checking">Cuenta de débito</option><option value="savings">Cuenta de ahorro</option><option value="investment">Inversión</option><option value="cash">Efectivo</option><option value="other">Otro activo</option></select></div>
    <div className="field"><label htmlFor="balance">Saldo inicial (MXN)</label><input id="balance" inputMode="decimal" aria-describedby={form.formState.errors.balance ? 'account-balance-error' : undefined} {...form.register('balance')} />{form.formState.errors.balance && <small id="account-balance-error" className="form-error">{form.formState.errors.balance.message}</small>}</div>
    <div className="field"><label htmlFor="rate">Tasa anual (%)</label><input id="rate" inputMode="decimal" aria-describedby="rate-help" {...form.register('rate')} /><small id="rate-help" className="muted">Escribe, por ejemplo, 10 para una tasa de 10%.</small>{form.formState.errors.rate && <small className="form-error">{form.formState.errors.rate.message}</small>}</div>
    <div className="field"><label htmlFor="rateType">Tipo de tasa</label><select id="rateType" {...form.register('rateType')}><option value="nominal">Nominal anual</option><option value="effective">Efectiva anual</option></select></div>
    {error && <p role="alert" className="form-error">{error}</p>}
    {success && <p role="status" className="stat-note">{success}</p>}
    <button className="button full-width" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Guardando…' : 'Guardar cuenta'}</button>
  </form>;
}
