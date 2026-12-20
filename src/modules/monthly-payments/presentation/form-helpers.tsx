'use client';

import type { InputHTMLAttributes } from 'react';
import Decimal from 'decimal.js';
import { AppError } from '@/shared/domain/errors';
import { CalendarDate } from '../domain/value-objects/calendar-date';

/** Splits an API error into messages per input and one general message (fields of inputs not on screen go there too). */
export function splitApiError(error: unknown, known: readonly string[], fallback: string) {
  if (!(error instanceof AppError)) return { fields: {} as Record<string, string>, general: error ? fallback : '' };
  const fields: Record<string, string> = {};
  const other: string[] = [];
  for (const item of error.fields) (known.includes(item.field) ? (fields[item.field] = item.message) : other.push(item.message));
  const general = error.fields.length === 0 ? error.message : other.join(' ');
  return { fields, general };
}

export const today = () => CalendarDate.today().toString();
export const isMoney = (value: string, places = 2) => new RegExp(`^\\d+(\\.\\d{1,${places}})?$`).test(value.trim());
export const isPositiveMoney = (value: string) => isMoney(value) && new Decimal(value.trim()).gt(0);

type FieldProps = { id: string; label: string; error?: string | undefined; hint?: string | undefined } & InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> };

export function Field({ id, label, error, hint, ...input }: FieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
    {hint && <small id={`${id}-hint`} className="muted">{hint}</small>}
    {error && <small id={`${id}-error`} className="form-error">{error}</small>}
  </div>;
}
