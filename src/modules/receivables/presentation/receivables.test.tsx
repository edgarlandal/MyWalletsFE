import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Decimal from 'decimal.js';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';
import type { Receivable } from '../application/contracts';
import { ReceivablesPage, netPosition } from './receivables-page';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const API = '/api/v1';
/** A tiny in-memory backend: it does the money math, the page must only show what it returns. */
let items: Receivable[] = [];
const requests: { method: string; path: string; body: unknown }[] = [];
const make = (id: string, debtor: string, amount: string, paid = '0.00'): Receivable => {
  const remaining = new Decimal(amount).minus(paid).toFixed(2);
  return { id, debtor, reason: null, amount, paid_amount: paid, remaining, settled: remaining === '0.00' };
};
const totalPending = () => items.reduce((sum, item) => sum.plus(item.remaining), new Decimal(0)).toFixed(2);
async function record(request: Request) {
  const text = request.method === 'POST' ? await request.text() : '';
  const body: unknown = text ? JSON.parse(text) : null;
  requests.push({ method: request.method, path: new URL(request.url).pathname, body });
  return body;
}

const server = setupServer(
  http.get(`${API}/debts/summary`, () => HttpResponse.json({ total_balance: '5000.00' })),
  http.get(`${API}/receivables`, () => HttpResponse.json({ items, total_pending: totalPending() })),
  http.post(`${API}/receivables`, async ({ request }) => {
    const body = await record(request) as { debtor: string; reason?: string; amount: string };
    const created = { ...make(`r${items.length + 1}`, body.debtor, new Decimal(body.amount).toFixed(2)), reason: body.reason ?? null };
    items = [created, ...items];
    return HttpResponse.json(created, { status: 201 });
  }),
  http.post(`${API}/receivables/:id/payments`, async ({ request, params }) => {
    const { amount } = await record(request) as { amount: string };
    const index = items.findIndex((item) => item.id === params.id);
    const current = items[index];
    if (!current) return HttpResponse.json({ code: 'not_found', message: 'No existe.', fields: [], request_id: 'x' }, { status: 404 });
    if (new Decimal(amount).gt(current.remaining)) {
      return HttpResponse.json({ code: 'validation_error', message: `El abono excede lo pendiente: ${current.remaining}`, fields: [], request_id: 'x' }, { status: 422 });
    }
    const updated = { ...make(current.id, current.debtor, current.amount, new Decimal(current.paid_amount).plus(amount).toFixed(2)), reason: current.reason };
    items = items.map((item) => item.id === updated.id ? updated : item);
    return HttpResponse.json(updated);
  }),
  http.delete(`${API}/receivables/:id`, async ({ request, params }) => {
    await record(request);
    items = items.filter((item) => item.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { server.resetHandlers(); requests.length = 0; items = []; });
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><NextIntlClientProvider locale="es-MX" messages={messages}><ReceivablesPage /></NextIntlClientProvider></QueryClientProvider>);
}
const stat = (label: string) => screen.getByText(label, { selector: '.stat-label' }).parentElement as HTMLElement;
const rowOf = (name: string) => screen.getByRole('cell', { name }).closest('tr') as HTMLElement;

describe('netPosition', () => {
  it('subtracts with Decimal and flags a negative net as in favor', () => {
    expect(netPosition('0.30', '0.10')).toEqual({ amount: '0.20', inFavor: false });
    expect(netPosition('100.00', '250.50')).toEqual({ amount: '150.50', inFavor: true });
  });
});

describe('ReceivablesPage', () => {
  it('creates a receivable and refreshes the header from the API', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText('Nadie te debe nada')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Agregar' })[0]!);
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Quién'), 'Juan');
    await user.type(within(dialog).getByLabelText('Por qué (opcional)'), 'Cena');
    await user.type(within(dialog).getByLabelText('Monto'), '1200');
    await user.click(within(dialog).getByRole('button', { name: 'Agregar' }));

    expect(await screen.findByRole('cell', { name: 'Juan' })).toBeInTheDocument();
    expect(requests[0]).toEqual({ method: 'POST', path: '/api/v1/receivables', body: { debtor: 'Juan', reason: 'Cena', amount: '1200' } });
    expect(within(stat('Me deben')).getByText(/1,200\.00/)).toBeInTheDocument();
    expect(within(stat('Neto')).getByText(/3,800\.00/)).toBeInTheDocument();
  });

  it('records a partial payment, prefilled with what remains', async () => {
    items = [make('r1', 'Juan', '1200.00')];
    const user = userEvent.setup();
    renderPage();
    await user.click(within(await screen.findByRole('row', { name: /Juan/ })).getByRole('button', { name: 'Registrar abono' }));
    const input = within(screen.getByRole('dialog')).getByLabelText('Monto');
    expect(input).toHaveValue('1200.00');
    await user.clear(input);
    await user.type(input, '300');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Registrar abono' }));

    await waitFor(() => expect(within(rowOf('Juan')).getByText(/900\.00/)).toBeInTheDocument());
    expect(requests[0]).toEqual({ method: 'POST', path: '/api/v1/receivables/r1/payments', body: { amount: '300' } });
    expect(within(stat('Me deben')).getByText(/900\.00/)).toBeInTheDocument();
  });

  it('settles a receivable and hides it while "Ocultar pagados" is on', async () => {
    items = [make('r1', 'Juan', '1200.00', '900.00')];
    const user = userEvent.setup();
    renderPage();
    await user.click(within(await screen.findByRole('row', { name: /Juan/ })).getByRole('button', { name: 'Registrar abono' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Registrar abono' }));

    await waitFor(() => expect(screen.queryByRole('cell', { name: 'Juan' })).not.toBeInTheDocument());
    expect(requests[0]?.body).toEqual({ amount: '300.00' });
    await user.click(screen.getByLabelText('Ocultar pagados'));
    const row = rowOf('Juan');
    expect(row).toHaveClass('receivable-settled');
    expect(within(row).getByText('Pagado', { selector: '.pill' })).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: 'Registrar abono' })).not.toBeInTheDocument();
  });

  it('shows the API 422 message when the payment exceeds what remains', async () => {
    items = [make('r1', 'Juan', '1200.00')];
    // The client also blocks this; simulate a stale remaining by paying on the server first.
    const user = userEvent.setup();
    renderPage();
    await user.click(within(await screen.findByRole('row', { name: /Juan/ })).getByRole('button', { name: 'Registrar abono' }));
    items = [make('r1', 'Juan', '1200.00', '1000.00')];
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Registrar abono' }));
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('El abono excede lo pendiente: 200.00');
  });

  it('blocks a payment above remaining on the client', async () => {
    items = [make('r1', 'Juan', '1200.00')];
    const user = userEvent.setup();
    renderPage();
    await user.click(within(await screen.findByRole('row', { name: /Juan/ })).getByRole('button', { name: 'Registrar abono' }));
    const input = within(screen.getByRole('dialog')).getByLabelText('Monto');
    await user.clear(input);
    await user.type(input, '1200.01');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Registrar abono' }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(requests).toHaveLength(0);
  });

  it('reuses the key when a failed payment is retried from a reopened dialog, but not for another receivable', async () => {
    items = [make('r1', 'Juan', '100.00'), make('r2', 'Ana', '100.00')];
    const sent: { id: unknown; key: string | null }[] = [];
    server.use(http.post(`${API}/receivables/:id/payments`, ({ request, params }) => {
      sent.push({ id: params.id, key: request.headers.get('Idempotency-Key') });
      return HttpResponse.error();
    }));
    const user = userEvent.setup();
    renderPage();
    for (const name of [/Juan/, /Juan/, /Ana/]) {
      await user.click(within(await screen.findByRole('row', { name })).getByRole('button', { name: 'Registrar abono' }));
      const dialog = screen.getByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Registrar abono' }));
      await within(dialog).findByRole('alert');
      await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    }
    expect(sent.map((entry) => entry.id)).toEqual(['r1', 'r1', 'r2']);
    expect(sent[0]?.key).toMatch(/^.{8,128}$/);
    expect(sent[1]?.key).toBe(sent[0]?.key);
    expect(sent[2]?.key).not.toBe(sent[0]?.key);
  });

  it('retries a new receivable with the same key', async () => {
    const keys: (string | null)[] = [];
    server.use(http.post(`${API}/receivables`, ({ request }) => { keys.push(request.headers.get('Idempotency-Key')); return HttpResponse.error(); }));
    const user = userEvent.setup();
    renderPage();
    await user.click((await screen.findAllByRole('button', { name: 'Agregar' }))[0]!);
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Quién'), 'Juan');
    await user.type(within(dialog).getByLabelText('Monto'), '10');
    await user.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    await within(dialog).findByRole('alert');
    await user.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toMatch(/^.{8,128}$/);
    expect(keys[1]).toBe(keys[0]);
  });

  it('deletes after confirming', async () => {
    items = [make('r1', 'Juan', '1200.00')];
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Eliminar registro de Juan' }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('¿Eliminar este registro?');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByText('Nadie te debe nada')).toBeInTheDocument();
    expect(requests[0]).toEqual({ method: 'DELETE', path: '/api/v1/receivables/r1', body: null });
  });
});
