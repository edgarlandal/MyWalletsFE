import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';
import type { Account } from '../application/contracts';
import { AccountForm } from './account-form';
import { AccountList } from './account-list';
import { TransactionForm } from './transaction-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const ACCOUNT_ID = '3f0c8a52-6a0e-4c0e-9a51-0d6d3a0f7b11';
const account: Account = { id: ACCOUNT_ID, name: 'Nómina', product_type: 'checking', currency: 'MXN', balance: '100.00', annual_rate: '0', rate_type: 'nominal', is_archived: false };
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const show = (ui: React.ReactNode) => render(<NextIntlClientProvider locale="es-MX" messages={messages}>{ui}</NextIntlClientProvider>);
/** Loses the first response, accepts the rest, and returns the keys received. */
function failFirst(path: string) {
  const keys: (string | null)[] = [];
  server.use(http.post(`/api/v1/${path}`, ({ request }) => {
    keys.push(request.headers.get('Idempotency-Key'));
    return keys.length === 1 ? HttpResponse.error() : HttpResponse.json({});
  }));
  return keys;
}
/** Submits, sees the failure and submits the same data again. */
async function submitTwice(button: string) {
  await userEvent.click(screen.getByRole('button', { name: button }));
  await screen.findByRole('alert');
  await userEvent.click(screen.getByRole('button', { name: button }));
  await screen.findByRole('status');
}
function expectSameKey(keys: (string | null)[]) {
  expect(keys).toHaveLength(2);
  expect(keys[0]).toMatch(/^.{8,128}$/);
  expect(keys[1]).toBe(keys[0]);
}

it('retries a movement with the same key and uses a new one for the next movement', async () => {
  const keys = failFirst('transactions');
  show(<TransactionForm accounts={[account]} />);
  const fill = async () => {
    await userEvent.type(screen.getByLabelText('Monto (MXN)'), '50');
    await userEvent.type(screen.getByLabelText('Descripción'), 'Café');
  };
  await fill();
  await submitTwice('Guardar movimiento');
  expectSameKey(keys);
  await fill();
  await userEvent.click(screen.getByRole('button', { name: 'Guardar movimiento' }));
  await waitFor(() => expect(keys).toHaveLength(3));
  expect(keys[2]).not.toBe(keys[0]);
});

it('retries a new account with the same key', async () => {
  const keys = failFirst('accounts');
  show(<AccountForm />);
  await userEvent.type(screen.getByLabelText('Nombre o alias'), 'Ahorro');
  await submitTwice('Guardar cuenta');
  expectSameKey(keys);
});

it('retries a balance adjustment with the same key', async () => {
  const keys = failFirst(`accounts/${ACCOUNT_ID}/balance-adjustments`);
  server.use(http.patch(`/api/v1/accounts/${ACCOUNT_ID}`, () => HttpResponse.json(account)));
  const { container } = show(<AccountList accounts={[account]} />);
  await userEvent.click(screen.getByRole('button', { name: messages.accounts.edit.action }));
  const balance = container.querySelector<HTMLInputElement>(`#account-${ACCOUNT_ID}-balance`)!;
  await userEvent.clear(balance);
  await userEvent.type(balance, '250');
  await submitTwice(messages.accounts.edit.save);
  expectSameKey(keys);
});
