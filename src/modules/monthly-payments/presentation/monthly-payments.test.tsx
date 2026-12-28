import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import messages from '@/shared/i18n/messages/es-MX.json';
import type { CalendarMonth, Installment, Plan } from '../application/contracts';
import { YearMonth } from '../domain/value-objects/year-month';
import { MonthsPage } from './months-page';
import { NewPlanPage } from './new-plan-page';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const API = '/api/v1';
const CARD = 'd1';
const month = YearMonth.current().toString();
const row = (overrides: Partial<Installment> = {}): Installment => ({
  id: 'i1', number: 1, month, amount: '400.00', paid_amount: '0.00', overpaid_amount: '0.00', status: 'pending', paid_on: null, source_account_id: null, ...overrides,
});
const plan = (installments: Installment[]): Plan => ({
  id: 'p1', debt_id: CARD, kind: 'purchase', description: 'Tele', principal: '1200.00', charge: '0.00', total_to_pay: '1200.00', term_months: 3,
  monthly_share: '400.00', purchase_date: '2026-12-01', annual_rate: '0', method: null, charge_type: null, charge_value: null, status: 'active', installments,
});

/** One card with one pending (or paid) row this month; the calendar re-reads `state` so refetches show API changes. */
const state = { installment: row(), cardBalance: '5000.00' };
const calendar = (): CalendarMonth[] => Array.from({ length: 6 }, (_, index) => {
  const value = YearMonth.current().addMonths(index).toString();
  if (index > 0) return { month: value, total: '0.00', paid: '0.00', pending: '0.00', debts: [] };
  const { installment } = state;
  const paid = installment.status === 'paid' ? installment.paid_amount : '0.00';
  return { month: value, total: '400.00', paid, pending: installment.status === 'paid' ? '0.00' : '400.00',
    debts: [{ debt_id: CARD, debt_name: 'Tarjeta Oro', total: '400.00', paid, entries: [{ plan_id: 'p1', description: 'Tele', installment }] }] };
});
const requests: { method: string; path: string; body: unknown }[] = [];
async function record(request: Request) {
  const text = request.method === 'GET' || request.method === 'DELETE' ? '' : await request.text();
  requests.push({ method: request.method, path: new URL(request.url).pathname, body: text ? JSON.parse(text) : null });
}

const server = setupServer(
  http.get(`${API}/cards`, () => HttpResponse.json({ items: [{ id: CARD, name: 'Tarjeta Oro', kind: 'credit_card', last_four_digits: '1234', currency: 'MXN', credit_limit: '20000.00', current_balance: state.cardBalance, monthly_payment: '0.00', available_credit: '15000.00' }], next_cursor: null, total: 1 })),
  http.get(`${API}/debts`, () => HttpResponse.json({ items: [], next_cursor: null, total: 0 })),
  http.get(`${API}/accounts`, () => HttpResponse.json([
    { id: 'a1', name: 'Nómina', product_type: 'checking', currency: 'MXN', balance: '10000.00', annual_rate: '0', rate_type: 'nominal', is_archived: false },
    { id: 'a2', name: 'Vieja', product_type: 'checking', currency: 'MXN', balance: '1.00', annual_rate: '0', rate_type: 'nominal', is_archived: true },
  ])),
  http.get(`${API}/monthly-payments/calendar`, async ({ request }) => { await record(request); return HttpResponse.json(calendar()); }),
  http.get(`${API}/monthly-payments/plans`, () => HttpResponse.json([plan([state.installment])])),
  http.post(`${API}/monthly-payments/plans/purchase`, async ({ request }) => {
    await record(request);
    return HttpResponse.json(plan([row(), row({ id: 'i2', number: 2 }), row({ id: 'i3', number: 3 })]), { status: 201 });
  }),
  http.post(`${API}/monthly-payments/installments/:id/payment`, async ({ request }) => {
    await record(request);
    const body = requests.at(-1)?.body as { amount: string; paid_on: string };
    state.installment = row({ status: 'paid', paid_amount: body.amount, paid_on: body.paid_on, source_account_id: 'a1' });
    state.cardBalance = '4600.00';
    return HttpResponse.json(plan([state.installment]));
  }),
  http.delete(`${API}/monthly-payments/installments/:id/payment`, async ({ request }) => {
    await record(request);
    state.installment = row();
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${API}/monthly-payments/debts/:debtId/months/:month/payment`, async ({ request }) => {
    await record(request);
    state.installment = row({ status: 'paid', paid_amount: '400.00' });
    return HttpResponse.json([plan([state.installment])]);
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { server.resetHandlers(); requests.length = 0; state.installment = row(); state.cardBalance = '5000.00'; });
afterAll(() => server.close());

function renderWithProviders(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } } });
  return { client, ...render(<QueryClientProvider client={client}><NextIntlClientProvider locale="es-MX" messages={messages} timeZone="America/Mexico_City"><NuqsTestingAdapter>{ui}</NuqsTestingAdapter></NextIntlClientProvider></QueryClientProvider>) };
}

describe('Pagos mensuales', () => {
  it('creates a purchase plan with interest and shows the returned plan and total to pay', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewPlanPage initialDebtId={CARD} />);
    await screen.findByText(/Deuda total actual: \$5,000.00/);
    await user.type(screen.getByLabelText('Descripción'), 'Tele');
    await user.type(screen.getByLabelText('Total de la compra (MXN)'), '1200');
    await user.type(screen.getByLabelText('Plazo (meses)'), '121');
    await user.click(screen.getByRole('button', { name: 'Crear plan' }));
    expect(await screen.findByText('Escribe un plazo de 1 a 120 meses.')).toBeInTheDocument();
    expect(requests).toHaveLength(0);

    await user.clear(screen.getByLabelText('Plazo (meses)'));
    await user.type(screen.getByLabelText('Plazo (meses)'), '3');
    await user.click(screen.getByRole('switch', { name: 'Con intereses' }));
    await user.clear(screen.getByLabelText('Tasa anual (%)'));
    await user.type(screen.getByLabelText('Tasa anual (%)'), '36');
    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    expect(await screen.findByRole('heading', { name: 'Plan creado' })).toBeInTheDocument();
    expect(screen.getAllByText('$1,200.00').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('row')).toHaveLength(4);
    const body = requests[0]?.body as Record<string, unknown>;
    expect(body).toMatchObject({ debt_id: CARD, description: 'Tele', total: '1200', term_months: 3, annual_rate: '36', method: 'french' });
    expect(body.purchase_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(body).not.toHaveProperty('first_month');
  });

  it.each([
    ['purchase', 'Total de la compra (MXN)'],
    ['deferral', messages.monthlyPayments.principal],
    ['manual', messages.monthlyPayments.rowAmount.replace('{number}', '1')],
  ] as const)('retries a failed %s plan with the same key', async (kind, amountLabel) => {
    const keys: (string | null)[] = [];
    server.use(http.post(`${API}/monthly-payments/plans/${kind}`, ({ request }) => { keys.push(request.headers.get('Idempotency-Key')); return HttpResponse.error(); }));
    const user = userEvent.setup();
    renderWithProviders(<NewPlanPage initialDebtId={CARD} />);
    await screen.findByText(/Deuda total actual/);
    await user.click(screen.getByRole('tab', { name: messages.monthlyPayments.kinds[kind] }));
    await user.type(screen.getByLabelText('Descripción'), 'Tele');
    await user.type(screen.getByLabelText(amountLabel), '1200');
    if (kind !== 'manual') await user.type(screen.getByLabelText('Plazo (meses)'), '3');
    if (kind === 'deferral') await user.type(screen.getByLabelText(messages.monthlyPayments.chargeAmount), '0');
    await user.click(screen.getByRole('button', { name: 'Crear plan' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Crear plan' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toMatch(/^.{8,128}$/);
    expect(keys[1]).toBe(keys[0]);
  });

  it('pays an installment from an account, then unmarks it, refetching the API data', async () => {
    const user = userEvent.setup();
    const { client } = renderWithProviders(<MonthsPage />);
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    await user.click(await screen.findByRole('checkbox', { name: 'Marcar como pagado: Tele 1/3' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Pagar desde una cuenta' }));
    await user.click(within(dialog).getByRole('button', { name: 'Marcar pagado' }));
    expect(await within(dialog).findByText('Selecciona la cuenta de origen.')).toBeInTheDocument();
    const select = within(dialog).getByLabelText('Cuenta de origen');
    await waitFor(() => expect(within(select).getAllByRole('option')).toHaveLength(2)); // archived account hidden
    await user.selectOptions(select, 'a1');
    await user.clear(within(dialog).getByLabelText('Monto (MXN)'));
    await user.type(within(dialog).getByLabelText('Monto (MXN)'), '300');
    await user.click(within(dialog).getByRole('button', { name: 'Marcar pagado' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const pay = requests.find((entry) => entry.method === 'POST');
    expect(pay?.path).toBe('/api/v1/monthly-payments/installments/i1/payment');
    expect(pay?.body).toMatchObject({ amount: '300', source_account_id: 'a1' });
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual(expect.arrayContaining([['monthly-payments'], ['debts'], ['accounts']]));
    expect(await screen.findByText('Pagado parcial ($300.00 de $400.00)')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Desmarcar pago: Tele 1/3' }));
    expect(await screen.findByRole('checkbox', { name: 'Marcar como pagado: Tele 1/3' })).not.toBeChecked();
    expect(requests.some((entry) => entry.method === 'DELETE' && entry.path === '/api/v1/monthly-payments/installments/i1/payment')).toBe(true);
  });

  it('pays every pending row of a debt in a month without an account', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MonthsPage />);
    await user.click(await screen.findByRole('button', { name: 'Pagar mes' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('Monto (MXN)')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Marcar pagado' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Pagar mes' })).not.toBeInTheDocument());
    const pay = requests.find((entry) => entry.method === 'POST');
    expect(pay?.path).toBe(`/api/v1/monthly-payments/debts/${CARD}/months/${month}/payment`);
    expect(pay?.body).toEqual({ paid_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });

  it('shows the API 409 message when the account has no balance and keeps the row pending', async () => {
    server.use(http.post(`${API}/monthly-payments/installments/:id/payment`, () => HttpResponse.json(
      { code: 'conflict', message: 'Saldo insuficiente en la cuenta de origen', fields: [], request_id: 'r1' }, { status: 409 })));
    const user = userEvent.setup();
    renderWithProviders(<MonthsPage />);
    await user.click(await screen.findByRole('checkbox', { name: 'Marcar como pagado: Tele 1/3' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Pagar desde una cuenta' }));
    await waitFor(() => expect(within(within(dialog).getByLabelText('Cuenta de origen')).getAllByRole('option')).toHaveLength(2));
    await user.selectOptions(within(dialog).getByLabelText('Cuenta de origen'), 'a1');
    await user.click(within(dialog).getByRole('button', { name: 'Marcar pagado' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Saldo insuficiente en la cuenta de origen');
    expect(within(dialog).getByRole('button', { name: 'Marcar pagado' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Marcar como pagado: Tele 1/3', hidden: true })).not.toBeChecked();
  });
});
