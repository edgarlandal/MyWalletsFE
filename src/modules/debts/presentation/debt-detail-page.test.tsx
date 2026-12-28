import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';
import type { Debt } from '../application/contracts';
import { DebtDetailPage } from './debt-detail-page';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const API = '/api/v1';
const CARD = `${API}/cards/d1`;
const cycle = {
  id: 'c1', statement_date: '2026-12-10', due_date: '2026-12-30', statement_balance: '3000.00', minimum_payment: '300.00', no_interest_payment: '3000.00',
  total_paid: '0.00', remaining_no_interest: '3000.00', overpaid_amount: '0.00', status: 'open_to_pay',
} as const;
const debt: Debt = {
  id: 'd1', name: 'Tarjeta Oro', kind: 'credit_card', revolving: true, issuer: { id: null, name: 'Banco' }, last_four_digits: '1234', currency: 'MXN',
  credit_limit: '20000.00', original_amount: null, current_balance: '5000.00', available_credit: '15000.00', credit_utilization: '0.2500', credit_balance: '50.00',
  statement_day: 10, due_day: 30, next_statement_date: null, next_due_date: '2026-12-30', days_until_statement: null, days_until_due: null, current_cycle: cycle,
  status: 'active', balance_origin: 'manual', last_manually_updated_at: null, monthly_payment: '0.00', notes: null, version: 1,
};

const writes: { path: string; key: string | null }[] = [];
let failing = false;
function write(reply: object) {
  return ({ request }: { request: Request }) => {
    writes.push({ path: new URL(request.url).pathname, key: request.headers.get('Idempotency-Key') });
    return failing ? HttpResponse.error() : HttpResponse.json(reply);
  };
}

const server = setupServer(
  http.get(CARD, () => HttpResponse.json(debt)),
  http.get(`${CARD}/cycles`, () => HttpResponse.json({ items: [cycle] })),
  http.get(`${CARD}/cycles/current`, () => HttpResponse.json(cycle)),
  http.get(`${CARD}/payments`, () => HttpResponse.json({ items: [] })),
  http.get(`${CARD}/payment-calendar`, () => HttpResponse.json({ statement_date: null, due_date: null, days_until_statement: null, days_until_due: null })),
  http.get(`${CARD}/reminder-settings`, () => HttpResponse.json({ statement_offsets: [7, 1], due_offsets: [7, 1], high_utilization_threshold: null, enabled: true })),
  http.get(`${API}/monthly-payments/plans`, () => HttpResponse.json([])),
  http.post(`${CARD}/payments`, write({ id: 'p1', debt_id: 'd1', amount: '100.00', overpayment_amount: '0.00' })),
  http.post(`${CARD}/credit-balance/apply`, write(cycle)),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => { writes.length = 0; failing = false; });
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><NextIntlClientProvider locale="es-MX" messages={messages} timeZone="America/Mexico_City"><DebtDetailPage debtId="d1" /></NextIntlClientProvider></QueryClientProvider>);
}

async function openPayment(user: UserEvent, amount: string) {
  await user.click(await screen.findByRole('button', { name: 'Registrar pago' }));
  await user.type(screen.getByLabelText('Monto del pago (MXN)'), amount);
  await user.click(screen.getByRole('button', { name: /^Fecha de pago/ }));
  await user.click(screen.getByRole('button', { name: 'Hoy' }));
}
const dialog = () => within(screen.getByRole('dialog'));
async function send(user: UserEvent, count: number) {
  await user.click(dialog().getByRole('button', { name: 'Registrar pago' }));
  await waitFor(() => expect(writes).toHaveLength(count));
}
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('payment idempotency', () => {
  it('reuses the key when the same payment is retried after a network error', async () => {
    const user = userEvent.setup();
    failing = true;
    renderPage();
    await openPayment(user, '100');
    await send(user, 1);
    await screen.findByRole('alert');
    failing = false;
    await send(user, 2);
    await closed();
    expect(writes[0]?.key).toBeTruthy();
    expect(writes[1]?.key).toBe(writes[0]?.key);
  });

  it('keeps the key when the dialog is closed and reopened after a failure', async () => {
    const user = userEvent.setup();
    failing = true;
    renderPage();
    await openPayment(user, '100');
    await send(user, 1);
    await screen.findByRole('alert');
    await user.click(dialog().getAllByRole('button', { name: 'Cancelar' })[0]!);
    await closed();
    await openPayment(user, '100');
    await send(user, 2);
    expect(writes[1]?.key).toBe(writes[0]?.key);
  });

  it('uses a new key when the amount changes', async () => {
    const user = userEvent.setup();
    failing = true;
    renderPage();
    await openPayment(user, '100');
    await send(user, 1);
    await screen.findByRole('alert');
    await user.type(screen.getByLabelText('Monto del pago (MXN)'), '5');
    await send(user, 2);
    expect(writes[1]?.key).not.toBe(writes[0]?.key);
  });

  it('uses a new key for an identical payment after a success', async () => {
    const user = userEvent.setup();
    renderPage();
    for (const count of [1, 2]) {
      await openPayment(user, '100');
      await send(user, count);
      await closed();
    }
    expect(writes[1]?.key).not.toBe(writes[0]?.key);
  });

  it('reuses the key when applying the same credit is retried', async () => {
    const user = userEvent.setup();
    failing = true;
    renderPage();
    await user.click(await screen.findByRole('button', { name: messages.debts.applyCredit }));
    await user.type(screen.getByLabelText(messages.debts.creditAmount), '50');
    for (const count of [1, 2]) {
      await user.click(dialog().getByRole('button', { name: messages.debts.applyCredit }));
      await waitFor(() => expect(writes).toHaveLength(count));
      await screen.findByRole('alert');
    }
    expect(writes[1]?.key).toBe(writes[0]?.key);
  });
});

describe('payment kinds', () => {
  it('offers only regular and extra payments and names applied credit in the history', async () => {
    server.use(http.get(`${CARD}/payments`, () => HttpResponse.json({ items: [{ id: 'p1', debt_id: 'd1', cycle_id: 'c1', amount: '50.00', paid_on: '2026-12-12', source_account_id: null, kind: 'credit_apply', status: 'active', overpayment_amount: '0.00', note: null, created_at: '2026-12-12T18:00:00Z' }] })));
    renderPage();
    expect(await screen.findByRole('cell', { name: 'Saldo a favor aplicado' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pago' }));
    const options = within(screen.getByLabelText(messages.debts.paymentKind)).getAllByRole('option').map((option) => (option as HTMLOptionElement).value);
    expect(options).toEqual(['regular', 'extra']);
  });
});

describe('failed sections', () => {
  const sectionError = 'No pudimos cargar esta sección.';
  const fail = () => HttpResponse.json({ message: 'x' }, { status: 500 });

  it('reports a failed payment history instead of an empty one, and retries it', async () => {
    const user = userEvent.setup();
    server.use(http.get(`${CARD}/payments`, fail, { once: true }));
    renderPage();
    expect(await screen.findByText(sectionError)).toBeInTheDocument();
    expect(screen.queryByText(messages.debts.noPayments)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText(messages.debts.noPayments)).toBeInTheDocument();
    expect(screen.queryByText(sectionError)).not.toBeInTheDocument();
  });

  it('blocks editing reminders that did not load', async () => {
    server.use(http.get(`${CARD}/reminder-settings`, fail));
    renderPage();
    expect(await screen.findByText(sectionError)).toBeInTheDocument();
    const section = within(screen.getByRole('heading', { name: messages.debts.reminders }).closest('section')!);
    expect(section.getByRole('button', { name: messages.debts.edit })).toBeDisabled();
    expect(section.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('opens the reminders with the saved days checked', async () => {
    const user = userEvent.setup();
    renderPage();
    const section = within((await screen.findByRole('heading', { name: messages.debts.reminders })).closest('section')!);
    const edit = section.getByRole('button', { name: messages.debts.edit });
    await waitFor(() => expect(edit).toBeEnabled());
    await user.click(edit);
    const checked = ['7', '3', '1', '0'].filter((day) => (dialog().getByRole('checkbox', { name: day }) as HTMLInputElement).checked);
    expect(checked).toEqual(['7', '1']);
  });
});
