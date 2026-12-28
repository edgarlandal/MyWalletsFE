import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';
import messages from '@/shared/i18n/messages/es-MX.json';
import { NotificationsPage } from './notifications-page';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const item = { id: 'n1', type: 'payment_due_today', debt_id: 'd1', cycle_id: null, title: 'x', message: 'Paga hoy', due_date: '2026-12-30', status: 'pending', snoozed_until: null, created_at: '2026-12-13T18:00:00Z' };
const server = setupServer(http.get('/api/v1/notifications', () => HttpResponse.json({ items: [item] })));
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { server.resetHandlers(); vi.clearAllMocks(); localStorage.clear(); });
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><NextIntlClientProvider locale="es-MX" messages={messages} timeZone="America/Mexico_City"><NuqsTestingAdapter><NotificationsPage /></NuqsTestingAdapter></NextIntlClientProvider></QueryClientProvider>);
}

it("snoozes with tomorrow's calendar date", async () => {
  const bodies: unknown[] = [];
  server.use(http.post('/api/v1/notifications/n1/snooze', async ({ request }) => { bodies.push(await request.json()); return new HttpResponse(null, { status: 204 }); }));
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: messages.notifications.snoozeOneDay }));
  await waitFor(() => expect(bodies).toEqual([{ snoozed_until: format(addDays(new Date(), 1), 'yyyy-MM-dd') }]));
  expect(toast.error).not.toHaveBeenCalled();
});

it('hides the amounts written inside a message', async () => {
  localStorage.setItem('mywallets:mask-amounts', 'true');
  server.use(http.get('/api/v1/notifications', () => HttpResponse.json({ items: [{ ...item, message: 'Se registró un pago de 1500.00 MXN para Tarjeta 24.' }] })));
  renderPage();
  expect(await screen.findByText(`Se registró un pago de ${messages.privacy.masked} para Tarjeta 24.`)).toBeInTheDocument();
});

it.each([['snooze', messages.notifications.snoozeOneDay], ['read', messages.notifications.markRead]])('reports a failed %s', async (action, button) => {
  server.use(http.post(`/api/v1/notifications/n1/${action}`, () => HttpResponse.json({ message: 'x' }, { status: 422 })));
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: button }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('No pudimos actualizar el aviso. Inténtalo de nuevo.'));
});
