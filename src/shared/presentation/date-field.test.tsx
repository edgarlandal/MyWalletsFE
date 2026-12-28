import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { NextIntlClientProvider } from 'next-intl';
import { createRef, useState } from 'react';
import messages from '@/shared/i18n/messages/es-MX.json';
import { DateField, parseCalendarDate, type DateFieldProps } from './date-field';

type Props = Partial<DateFieldProps> & { initial?: string | null; spy?: (value: string | null) => void };

function Harness({ initial = null, spy, ...props }: Props) {
  const [value, setValue] = useState<string | null>(initial);
  return <NextIntlClientProvider locale="es-MX" timeZone="America/Mexico_City" messages={messages}>
    <DateField label="Fecha de pago" value={value} onChange={(next) => { setValue(next); spy?.(next); }} {...props} />
  </NextIntlClientProvider>;
}

// Landmarks ('region') belong to the page shell, not to an isolated field; every other rule stays on.
const fieldOnly = { rules: { region: { enabled: false } } };
const trigger = () => screen.getByRole('button', { name: /Fecha de pago/ });
const day = (name: RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 14, 12));
});
afterEach(() => vi.useRealTimers());

describe('parseCalendarDate', () => {
  it('parses calendar dates at local midnight and rejects impossible ones', () => {
    expect(parseCalendarDate('2026-12-15')?.getDate()).toBe(15);
    expect(parseCalendarDate('2026-02-30')).toBeUndefined();
    expect(parseCalendarDate('15/12/2026')).toBeUndefined();
    expect(parseCalendarDate(null)).toBeUndefined();
  });
});

describe('DateField', () => {
  it('announces the label and the chosen date without shifting the day', () => {
    render(<Harness initial="2026-12-15" />);
    expect(trigger()).toHaveAccessibleName('Fecha de pago 15 de diciembre de 2026');
    render(<Harness />);
    expect(screen.getByText('Selecciona una fecha')).toBeInTheDocument();
  });

  it('keeps the day when the app time zone is behind the browser', () => {
    render(<NextIntlClientProvider locale="es-MX" timeZone="Pacific/Pago_Pago" messages={messages}><DateField label="Fecha de pago" value="2026-12-15" onChange={() => {}} /></NextIntlClientProvider>);
    expect(trigger()).toHaveAccessibleName('Fecha de pago 15 de diciembre de 2026');
  });

  it('opens a calendar and returns the picked day as YYYY-MM-DD', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="2026-12-15" spy={spy} />);
    await user.click(trigger());
    await user.click(day(/20 de diciembre de 2026/));
    expect(spy).toHaveBeenCalledWith('2026-12-20');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger()).toHaveAccessibleName('Fecha de pago 20 de diciembre de 2026');
  });

  it('disables days outside min/max', async () => {
    const user = userEvent.setup();
    render(<Harness min="2026-12-10" max="2026-12-20" />);
    await user.click(trigger());
    expect(day(/\b9 de diciembre de 2026/)).toBeDisabled();
    expect(day(/21 de diciembre de 2026/)).toBeDisabled();
    expect(day(/10 de diciembre de 2026/)).toBeEnabled();
  });

  it('picks today and clears an optional date', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial="2026-12-01" spy={spy} clearable />);
    await user.click(trigger());
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(spy).toHaveBeenLastCalledWith('2026-12-14');
    await user.click(trigger());
    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(spy).toHaveBeenLastCalledWith(null);
  });

  it('disables "Hoy" when today is out of range', async () => {
    const user = userEvent.setup();
    render(<Harness min="2027-01-01" />);
    await user.click(trigger());
    expect(screen.getByRole('button', { name: 'Hoy' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument();
  });

  it('links the error message and passes axe closed and open', async () => {
    const user = userEvent.setup();
    const { baseElement } = render(<Harness error="El primer pago no puede ser anterior a la compra." hint="Formato de calendario" />);
    expect(trigger()).toHaveAttribute('data-invalid', 'true');
    expect(trigger()).toHaveAccessibleDescription('El primer pago no puede ser anterior a la compra. Formato de calendario');
    expect((await axe(baseElement, fieldOnly)).violations).toHaveLength(0);
    await user.click(trigger());
    expect(screen.getByRole('dialog', { name: 'Calendario: Fecha de pago' })).toBeInTheDocument();
    expect((await axe(baseElement, fieldOnly)).violations).toHaveLength(0);
  });

  it('submits the value with FormData under its name and forwards the ref for focus', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(<form><Harness name="paid_on" ref={ref} /></form>);
    const form = container.querySelector('form')!;
    expect(new FormData(form).get('paid_on')).toBe('');
    await user.click(trigger());
    await user.click(day(/18 de diciembre de 2026/));
    expect(new FormData(form).get('paid_on')).toBe('2026-12-18');
    ref.current?.focus();
    expect(trigger()).toHaveFocus();
  });
});
