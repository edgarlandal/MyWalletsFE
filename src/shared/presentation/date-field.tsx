'use client';

import { useId, useRef, useState, type Ref } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { DayPicker } from 'react-day-picker';
import { es } from 'react-day-picker/locale';
import { addYears, format, isValid, parse } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import { useTranslations } from 'next-intl';
import 'react-day-picker/style.css';

const ISO = 'yyyy-MM-dd';
// Browser time zone on purpose: values are local-midnight dates, so any other zone could show another day.
const longDate = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' });

/**
 * YYYY-MM-DD → local-midnight Date (undefined when empty or not a real date).
 * Local parsing avoids `new Date('2026-12-15')`, which is UTC and shows the previous day in Mexico.
 */
export function parseCalendarDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const date = parse(value, ISO, new Date());
  return isValid(date) && format(date, ISO) === value ? date : undefined;
}

export const toCalendarString = (date: Date) => format(date, ISO);

export type DateFieldProps = {
  label: string;
  /** Calendar date as YYYY-MM-DD, or null when empty. */
  value: string | null;
  onChange: (value: string | null) => void;
  onBlur?: (() => void) | undefined;
  /** Inclusive bounds as YYYY-MM-DD; days outside are disabled. */
  min?: string | undefined;
  max?: string | undefined;
  error?: string | undefined;
  hint?: string | undefined;
  disabled?: boolean | undefined;
  /** Shows "Limpiar" for optional dates. */
  clearable?: boolean | undefined;
  id?: string | undefined;
  /** For forms read with FormData: submits the value as YYYY-MM-DD under this name. */
  name?: string | undefined;
  /** Lets React Hook Form focus the field on a validation error. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/** Accessible date field: label + button that opens a keyboard-navigable calendar. Works with React Hook Form's Controller. */
export function DateField({ label, value, onChange, onBlur, min, max, error, hint, disabled, clearable, id, name, ref }: DateFieldProps) {
  const t = useTranslations('datePicker');
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [open, setOpen] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  // Inside a modal <dialog> everything outside it is inert, so the calendar must render within the dialog.
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  const selected = parseCalendarDate(value);
  const minDate = parseCalendarDate(min);
  const maxDate = parseCalendarDate(max);
  const today = new Date();
  const todayAllowed = (!min || toCalendarString(today) >= min) && (!max || toCalendarString(today) <= max);
  const describedBy = [error && `${fieldId}-error`, hint && `${fieldId}-hint`].filter(Boolean).join(' ') || undefined;

  const disabledDays = [...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])];

  function choose(date: Date | null) {
    onChange(date ? toCalendarString(date) : null);
    setOpen(false);
  }

  return <div className="field" ref={fieldRef}>
    <span className="date-field-label" id={`${fieldId}-label`}>{label}</span>
    <Popover.Root open={open} onOpenChange={(next) => { if (next) setPortalContainer(fieldRef.current?.closest('dialog') ?? null); setOpen(next); if (!next) onBlur?.(); }}>
      <Popover.Trigger asChild>
        <button
          ref={ref} type="button" id={fieldId} className="date-field-trigger" disabled={disabled}
          aria-labelledby={`${fieldId}-label ${fieldId}-value`} aria-describedby={describedBy} data-invalid={error ? true : undefined}
        >
          <span id={`${fieldId}-value`} className={selected ? undefined : 'date-field-placeholder'}>
            {selected ? longDate.format(selected) : t('placeholder')}
          </span>
          <CalendarDays size={17} aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal container={portalContainer ?? undefined}>
        <Popover.Content className="date-field-popover" align="start" sideOffset={6} aria-label={t('calendar', { label })}>
          <DayPicker
            mode="single" locale={es} selected={selected} onSelect={(date) => choose(date ?? null)}
            defaultMonth={selected ?? (todayAllowed ? today : minDate ?? maxDate ?? today)} disabled={disabledDays}
            captionLayout="dropdown" startMonth={minDate ?? addYears(today, -10)} endMonth={maxDate ?? addYears(today, 10)}
            autoFocus
          />
          <div className="date-field-actions">
            <button type="button" className="button secondary" onClick={() => choose(today)} disabled={!todayAllowed}>{t('today')}</button>
            {clearable && <button type="button" className="button secondary" onClick={() => choose(null)} disabled={!selected}>{t('clear')}</button>}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
    {name && <input type="hidden" name={name} value={value ?? ''} />}
    {hint && <small id={`${fieldId}-hint`} className="date-field-hint">{hint}</small>}
    {error && <small id={`${fieldId}-error`} className="form-error">{error}</small>}
  </div>;
}
