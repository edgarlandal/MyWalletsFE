import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';
import type { DebtsSummary } from '../application/contracts';
import { DebtsSummaryPanel } from './debts-summary';

const state: { data: DebtsSummary | undefined } = { data: undefined };
vi.mock('./query-hooks', () => ({ useDebtsSummary: () => ({ isSuccess: state.data !== undefined, data: state.data }) }));

const base: DebtsSummary = {
  currency: 'MXN', as_of: '2026-12-18',
  counts: { cards: 2, loans: 1, overdue: 0, missing_statement: 0 },
  total_balance: '23450.00', credit_balance_total: '0.00',
  cards: { total_balance: '8200.00', total_credit_limit: '32000.00', available_credit: '23800.00', utilization: '0.2563' },
  loans: { total_balance: '15250.00', monthly_payment_total: '2100.00' },
  this_period: { window_end: '2027-01-17', minimum_remaining_total: '650.00', no_interest_remaining_total: '5100.00', loan_payments_total: '2100.00' },
  next_due: { debt_id: 'd1', name: 'Tarjeta Oro', kind: 'credit_card', due_date: '2026-12-30', days_until_due: 12, amount_due: '2500.00', minimum_remaining: '300.00' },
  upcoming: [{ debt_id: 'd1', name: 'Tarjeta Oro', kind: 'credit_card', due_date: '2026-12-30', days_until_due: 12, minimum_remaining: '300.00', no_interest_remaining: '2500.00', monthly_payment: null, cycle_status: 'partially_paid' }],
};

const renderPanel = (data: DebtsSummary | undefined) => {
  state.data = data;
  return render(<NextIntlClientProvider locale="es-MX" messages={messages}><DebtsSummaryPanel /></NextIntlClientProvider>);
};

describe('DebtsSummaryPanel', () => {
  it('leads with the no-interest amount and links to the next debt to pay', () => {
    const { getByRole, getByText } = renderPanel(base);
    expect(getByRole('heading', { name: 'Para no generar intereses en los próximos 30 días' })).toBeInTheDocument();
    expect(getByText('$5,100.00')).toBeInTheDocument();
    expect(getByRole('link', { name: 'Pagar Tarjeta Oro' })).toHaveAttribute('href', '/debts/d1');
    expect(getByText('25.6 %')).toBeInTheDocument();
    expect(getByText('Mínimo para no caer en atraso:')).toBeInTheDocument();
  });

  it('says the minimums are covered instead of showing $0.00', () => {
    const { getByText } = renderPanel({ ...base, this_period: { ...base.this_period, minimum_remaining_total: '0.00' }, upcoming: [{ ...base.upcoming[0]!, minimum_remaining: '0.00' }] });
    expect(getByText('Ya cubriste los pagos mínimos.')).toBeInTheDocument();
    expect(getByText('Mínimo cubierto')).toBeInTheDocument();
  });

  it('leads with loan payments when there are no cards, and warns about missing statements', () => {
    const { getByRole, getByText } = renderPanel({ ...base, counts: { ...base.counts, cards: 0, missing_statement: 1 } });
    expect(getByRole('heading', { name: 'Mensualidades de los próximos 30 días' })).toBeInTheDocument();
    expect(getByText('$2,100.00')).toBeInTheDocument();
    expect(getByText(/A 1 tarjeta le falta su estado de cuenta/)).toBeInTheDocument();
  });

  it('renders nothing without debts or while loading', () => {
    expect(renderPanel({ ...base, counts: { ...base.counts, cards: 0, loans: 0 } }).container).toBeEmptyDOMElement();
    expect(renderPanel(undefined).container).toBeEmptyDOMElement();
  });
});
