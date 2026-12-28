'use client';

import { useEffect, useState } from 'react';
import Decimal from 'decimal.js';
import { useTranslations } from 'next-intl';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import type { Debt, DebtKind, DebtUpdateInput, DebtWriteInput } from '../application/contracts';
import { DEBT_KIND_CONFIGURATION, type DebtFormField } from '../domain/debt-kind-config';
import { useCreateDebt, useUpdateDebt } from './query-hooks';
import { Rate } from '@/shared/domain/rate';
import { AppError } from '@/shared/domain/errors';
import { DateField, parseCalendarDate, toCalendarString } from '@/shared/presentation/date-field';
import { ModalDialog } from '@/shared/presentation/modal-dialog';

export type DebtFormValues = {
  name: string; issuerName: string; kind: DebtKind; currency: 'MXN'; lastFour: string;
  creditLimit: string; originalAmount: string; currentBalance: string; statementDay: string; dueDay: string; nextDueDate: string;
  ratePercent: string; rateType: 'nominal' | 'effective'; monthlyPayment: string; termMonths: string;
  notes: string;
};

const decimalPattern = /^\d+(\.\d{1,2})?$/;
const sameAmount = (a: string, b: string) => decimalPattern.test(a) && new Decimal(a).eq(b);
const debtFormFieldMap: Partial<Record<string, FieldPath<DebtFormValues>>> = {
  name: 'name', issuer_name: 'issuerName', kind: 'kind', last_four_digits: 'lastFour', credit_limit: 'creditLimit',
  original_amount: 'originalAmount', current_balance: 'currentBalance', statement_day: 'statementDay', due_day: 'dueDay',
  ordinary_rate: 'ratePercent', ordinary_rate_type: 'rateType', monthly_payment: 'monthlyPayment', term_months: 'termMonths',
  next_due_date: 'nextDueDate', notes: 'notes',
};

/** Pass the stored debt when editing. */
export function buildDebtSchema(messages: Record<'required' | 'money' | 'rate' | 'digits' | 'day' | 'date' | 'monthlyPayment' | 'notes', string>, debt?: Pick<Debt, 'current_balance' | 'monthly_payment'>) {
  return z.object({
    name: z.string().trim().min(1, messages.required).max(120),
    issuerName: z.string().trim().min(1, messages.required).max(120),
    kind: z.enum(['credit_card', 'personal_loan', 'auto_loan', 'mortgage', 'other']),
    currency: z.literal('MXN'),
    lastFour: z.string().refine((value) => value === '' || /^\d{4}$/.test(value), messages.digits),
    creditLimit: z.string().refine((value) => value === '' || decimalPattern.test(value), messages.money),
    originalAmount: z.string().refine((value) => value === '' || decimalPattern.test(value), messages.money),
    currentBalance: z.string().refine((value) => decimalPattern.test(value), messages.money),
    statementDay: z.string().refine((value) => value === '' || (/^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 31), messages.day),
    dueDay: z.string().refine((value) => value === '' || (/^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 31), messages.day),
    nextDueDate: z.string().refine((value) => value === '' || parseCalendarDate(value) !== undefined, messages.date),
    ratePercent: z.string().refine((value) => value === '' || /^\d+(\.\d{1,6})?$/.test(value), messages.rate),
    rateType: z.enum(['nominal', 'effective']),
    notes: z.string().max(500, messages.notes),
    monthlyPayment: z.string().refine((value) => value === '' || decimalPattern.test(value), messages.money),
    termMonths: z.string().refine((value) => value === '' || /^\d+$/.test(value), messages.required),
  }).superRefine((values, context) => {
    const fields = DEBT_KIND_CONFIGURATION[values.kind].formFields;
    const required: Partial<Record<DebtFormField, keyof DebtFormValues>> = {
      creditLimit: 'creditLimit', originalAmount: 'originalAmount', statementDay: 'statementDay',
      dueDay: 'dueDay', monthlyPayment: 'monthlyPayment',
      // The API does not return the stored term (blank keeps it) and cannot change next_due_date, so both are only required when creating.
      ...(debt ? {} : { termMonths: 'termMonths' as const, nextDueDate: 'nextDueDate' as const }),
    };
    for (const field of fields) {
      const input = required[field];
      if (input && values[input] === '') context.addIssue({ code: 'custom', path: [input], message: messages.required });
    }
    // Payments can bring the balance below a valid monthly payment; that must not block editing the other fields.
    const unchanged = debt && sameAmount(values.currentBalance, debt.current_balance) && sameAmount(values.monthlyPayment, debt.monthly_payment);
    if (!unchanged && (fields as readonly DebtFormField[]).includes('monthlyPayment') && decimalPattern.test(values.monthlyPayment)
      && decimalPattern.test(values.currentBalance) && new Decimal(values.monthlyPayment).gt(values.currentBalance)) {
      context.addIssue({ code: 'custom', path: ['monthlyPayment'], message: messages.monthlyPayment });
    }
  });
}

type FieldConfig = { label: string; kind: 'text' | 'money' | 'day' | 'rate' | 'rateType' | 'date'; formKey: FieldPath<DebtFormValues> };
const fieldConfigs: Partial<Record<DebtFormField, FieldConfig>> = {
  lastFour: { label: 'lastFour', kind: 'text', formKey: 'lastFour' },
  creditLimit: { label: 'creditLimit', kind: 'money', formKey: 'creditLimit' },
  originalAmount: { label: 'originalAmount', kind: 'money', formKey: 'originalAmount' },
  statementDay: { label: 'statementDay', kind: 'day', formKey: 'statementDay' },
  dueDay: { label: 'dueDay', kind: 'day', formKey: 'dueDay' },
  nextDueDate: { label: 'nextDueDateInput', kind: 'date', formKey: 'nextDueDate' },
  ratePercent: { label: 'annualRate', kind: 'rate', formKey: 'ratePercent' },
  rateType: { label: 'rateType', kind: 'rateType', formKey: 'rateType' },
  monthlyPayment: { label: 'monthlyPayment', kind: 'money', formKey: 'monthlyPayment' },
  termMonths: { label: 'termMonths', kind: 'day', formKey: 'termMonths' },
};

export type Attempt = { body: string; key: string };
export function nextAttempt(previous: Attempt | null, body: string): Attempt {
  return previous?.body === body ? previous : { body, key: crypto.randomUUID() };
}

export function toWriteInput(values: DebtFormValues): DebtWriteInput {
  const config = DEBT_KIND_CONFIGURATION[values.kind];
  // Fields of another kind keep their values after switching kind; sending them gets a 422 (e.g. credit_limit on a loan).
  const shown = new Set<DebtFormField>(config.formFields);
  const input: DebtWriteInput = {
    name: values.name,
    kind: values.kind,
    revolving: config.revolving,
    issuer_name: values.issuerName,
    currency: values.currency,
    current_balance: values.currentBalance,
  };
  if (shown.has('lastFour') && values.lastFour) input.last_four_digits = values.lastFour;
  if (shown.has('creditLimit') && values.creditLimit) input.credit_limit = values.creditLimit;
  if (shown.has('originalAmount') && values.originalAmount) input.original_amount = values.originalAmount;
  if (shown.has('statementDay') && values.statementDay) input.statement_day = Number(values.statementDay);
  if (shown.has('dueDay') && values.dueDay) input.due_day = Number(values.dueDay);
  if (shown.has('ratePercent') && values.ratePercent) {
    // The API takes the rate as a fraction and needs unit, type and valid-from together; the form captures an annual rate valid from today.
    input.ordinary_rate = Rate.fromPercentString(values.ratePercent).toApiString();
    input.ordinary_rate_unit = 'annual';
    input.ordinary_rate_type = values.rateType;
    input.ordinary_rate_valid_from = toCalendarString(new Date());
  }
  if (shown.has('monthlyPayment') && values.monthlyPayment) input.monthly_payment = values.monthlyPayment;
  if (shown.has('nextDueDate') && values.nextDueDate) input.next_due_date = values.nextDueDate;
  if (shown.has('termMonths') && values.termMonths) input.term_months = Number(values.termMonths);
  if (values.notes) input.notes = values.notes;
  return input;
}

/** Unchanged amounts are left out (the API re-checks the monthly payment when it gets them); emptied optional texts are cleared. */
export function toUpdateInput(values: DebtFormValues, debt: Debt): DebtUpdateInput {
  const input: DebtUpdateInput = { ...toWriteInput(values), notes: values.notes || null, expected_version: debt.version };
  if (sameAmount(values.currentBalance, debt.current_balance)) delete input.current_balance;
  if (sameAmount(values.monthlyPayment, debt.monthly_payment)) delete input.monthly_payment;
  if ((DEBT_KIND_CONFIGURATION[values.kind].formFields as readonly DebtFormField[]).includes('lastFour')) input.last_four_digits = values.lastFour || null;
  return input;
}

export function DebtForm({ debt, onClose }: { debt?: Debt; onClose: () => void }) {
  const t = useTranslations('debts');
  const [serverError, setServerError] = useState('');
  const createMutation = useCreateDebt();
  const updateMutation = useUpdateDebt(debt?.id ?? '');
  const schema = buildDebtSchema({ required: t('errorRequired'), money: t('errorMoney'), rate: t('errorRate'), digits: t('errorDigits'), day: t('errorDay'), date: t('dateRequired'), monthlyPayment: t('errorMonthlyPayment'), notes: t('errorNotes') }, debt);
  const form = useForm<DebtFormValues>({
    resolver: zodResolver(schema),
    defaultValues: debt ? {
      name: debt.name, issuerName: debt.issuer?.name ?? '', kind: debt.kind, currency: 'MXN',
      lastFour: debt.last_four_digits ?? '', creditLimit: debt.credit_limit ?? '', originalAmount: debt.original_amount ?? '',
      currentBalance: debt.current_balance, statementDay: debt.statement_day?.toString() ?? '', dueDay: debt.due_day?.toString() ?? '',
      // The API does not return the stored rate or term; leaving them blank keeps them unchanged on save.
      nextDueDate: debt.next_due_date ?? '', ratePercent: '', rateType: 'nominal', monthlyPayment: debt.monthly_payment, termMonths: '',
      notes: debt.notes ?? '',
    } : {
      name: '', issuerName: '', kind: 'credit_card', currency: 'MXN', lastFour: '', creditLimit: '', originalAmount: '',
      currentBalance: '', statementDay: '', dueDay: '', nextDueDate: '', ratePercent: '', rateType: 'nominal', monthlyPayment: '', termMonths: '',
      notes: '',
    },
  });
  const kind = useWatch({ control: form.control, name: 'kind' });
  const config = DEBT_KIND_CONFIGURATION[kind];
  const isSaving = createMutation.isPending || updateMutation.isPending;
  // One key per payload: retries of the same data reuse it (no duplicates); edited data gets a new one (reusing it is a 409).
  const [attempt, setAttempt] = useState<Attempt | null>(null);

  useEffect(() => {
    if (!form.formState.isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [form.formState.isDirty]);

  function requestClose() {
    if (form.formState.isDirty && !window.confirm(t('unsavedChanges'))) return;
    onClose();
  }

  async function submit(values: DebtFormValues) {
    setServerError('');
    try {
      if (debt) {
        await updateMutation.mutateAsync(toUpdateInput(values, debt));
        toast.success(t('updated'));
      }
      else {
        const input = toWriteInput(values);
        const next = nextAttempt(attempt, JSON.stringify(input));
        setAttempt(next);
        await createMutation.mutateAsync({ input, idempotencyKey: next.key });
        toast.success(t('createdNamed', { name: input.name }));
      }
      onClose();
    } catch (error) {
      if (error instanceof AppError && error.fields.length) {
        let matchedField = false;
        for (const field of error.fields) {
          const target = debtFormFieldMap[field.field];
          if (target) { form.setError(target, { type: 'server', message: field.message }); matchedField = true; }
        }
        const firstField = error.fields[0];
        if (firstField) {
          const target = debtFormFieldMap[firstField.field];
          if (target) form.setFocus(target);
        }
        // Cross-field rules arrive with an empty field name; their message says what to fix.
        const unmatched = error.fields.filter((field) => !debtFormFieldMap[field.field]).map((field) => field.message.replace(/^Value error, /, ''));
        if (!matchedField || unmatched.length) setServerError(unmatched.length ? unmatched.join(' ') : error.message);
      } else setServerError(error instanceof Error ? error.message : t('loadError'));
    }
  }

  function renderField(field: DebtFormField) {
    const definition = fieldConfigs[field];
    if (!definition) return null;
    const id = `debt-${debt?.id ?? 'new'}-${field}`;
    const error = form.formState.errors[definition.formKey]?.message;
    if (definition.kind === 'date') {
      if (debt) return null;
      return <Controller key={field} control={form.control} name="nextDueDate" render={({ field: control }) => <DateField
        id={id} label={t(definition.label)} ref={control.ref} value={control.value || null} error={error}
        onChange={(value) => control.onChange(value ?? '')} onBlur={control.onBlur}
      />} />;
    }
    if (definition.kind === 'rateType') return <div className="field" key={field}><label htmlFor={id}>{t(definition.label)}</label><select id={id} {...form.register(definition.formKey)}><option value="nominal">{t('nominal')}</option><option value="effective">{t('effective')}</option></select></div>;
    return <div className="field" key={field}><label htmlFor={id}>{t(definition.label)}</label><input id={id} inputMode={definition.kind === 'text' ? 'text' : 'decimal'} aria-describedby={error ? `${id}-error` : undefined} {...form.register(definition.formKey)} />{error && <small id={`${id}-error`} className="form-error">{error}</small>}</div>;
  }

  const kindLabels: Record<DebtKind, string> = { credit_card: t('kinds.credit_card'), personal_loan: t('kinds.personal_loan'), auto_loan: t('kinds.auto_loan'), mortgage: t('kinds.mortgage'), other: t('kinds.other') };
  return <ModalDialog labelledBy="debt-form-title" onClose={requestClose} closeOnBackdrop>
      <div className="panel-head"><h2 id="debt-form-title">{debt ? t('editTitle') : t('createTitle')}</h2><button type="button" className="icon-button" onClick={requestClose} aria-label={t('cancel')}><X size={17} /></button></div>
      <form onSubmit={form.handleSubmit(submit)} noValidate>
        <div className="edit-fields">
          <div className="field"><label htmlFor="debt-name">{t('name')}</label><input id="debt-name" {...form.register('name')} />{form.formState.errors.name && <small className="form-error">{form.formState.errors.name.message}</small>}</div>
          <div className="field"><label htmlFor="debt-issuer">{t('issuer')}</label><input id="debt-issuer" {...form.register('issuerName')} />{form.formState.errors.issuerName && <small className="form-error">{form.formState.errors.issuerName.message}</small>}</div>
          <div className="field"><label htmlFor="debt-kind">{t('kind')}</label><select id="debt-kind" disabled={Boolean(debt)} {...form.register('kind')}>{Object.entries(kindLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>
          <div className="field"><label htmlFor="debt-balance">{t('currentBalanceInput')}</label><input id="debt-balance" inputMode="decimal" {...form.register('currentBalance')} />{form.formState.errors.currentBalance && <small className="form-error">{form.formState.errors.currentBalance.message}</small>}</div>
          {config.formFields.map(renderField)}
          <div className="field"><label htmlFor="debt-notes">{t('notes')}</label><textarea id="debt-notes" rows={3} aria-describedby={form.formState.errors.notes ? 'debt-notes-error' : undefined} {...form.register('notes')} />{form.formState.errors.notes && <small id="debt-notes-error" className="form-error">{form.formState.errors.notes.message}</small>}</div>
        </div>
        {serverError && <p role="alert" className="form-error">{serverError}</p>}
        <div className="edit-actions"><button type="button" className="button secondary" onClick={requestClose}>{t('cancel')}</button><button className="button" disabled={isSaving}>{isSaving ? t('saving') : debt ? t('saveChanges') : t('save')}</button></div>
      </form>
  </ModalDialog>;
}
