import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import messages from '@/shared/i18n/messages/es-MX.json';
import { DebtsPage } from './debts-page';

let lists = 0;
const empty = { items: [], next_cursor: null, total: 0 };
const server = setupServer(
  http.get('/api/v1/debts/summary', () => HttpResponse.json({}, { status: 500 })),
  http.get('/api/v1/cards', () => { lists += 1; return HttpResponse.json(empty); }),
  http.get('/api/v1/debts', () => HttpResponse.json(empty)),
);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());

it('searches once per typed word, without filling the history', async () => {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><NextIntlClientProvider locale="es-MX" messages={messages} timeZone="America/Mexico_City"><NuqsTestingAdapter hasMemory onUrlUpdate={onUrlUpdate}><DebtsPage /></NuqsTestingAdapter></NextIntlClientProvider></QueryClientProvider>);
  await screen.findByText(messages.debts.emptyTitle);
  expect(lists).toBe(1);

  const search = screen.getByRole('textbox', { name: messages.debts.search });
  await userEvent.type(search, 'banco');
  expect(search).toHaveValue('banco');
  const searches = () => client.getQueryCache().getAll().map((query) => (query.queryKey[2] as { search?: string } | undefined)?.search).filter(Boolean);
  await waitFor(() => expect(searches()).toEqual(['banco']));
  await waitFor(() => expect(lists).toBe(2));
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
  expect(onUrlUpdate.mock.calls.every(([update]) => update.options.history === 'replace')).toBe(true);
});
