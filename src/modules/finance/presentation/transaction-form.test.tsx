import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';
import type { Account } from '../application/contracts';
import { TransactionForm } from './transaction-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

it('offers only the kinds the API accepts (balance adjustments live in the account form)', () => {
  render(<NextIntlClientProvider locale="es-MX" messages={messages}><TransactionForm accounts={[{ id: 'a1', name: 'Nómina' } as Account]} /></NextIntlClientProvider>);
  const options = within(screen.getByLabelText('Tipo de movimiento')).getAllByRole('option').map((option) => (option as HTMLOptionElement).value);
  expect(options).toEqual(['expense', 'income', 'interest', 'fee']);
});
