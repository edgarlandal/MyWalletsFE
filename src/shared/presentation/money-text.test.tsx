import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';
import messages from '@/shared/i18n/messages/es-MX.json';
import { InstallmentStatus } from '@/modules/monthly-payments/presentation/installment-status';
import { BarList } from './bar-list';
import { MaskAmountsToggle, MoneyText, useFormatMoney } from './money-text';

function Sentence() { return <p>{`pagado ${useFormatMoney()('1200.00')}`}</p>; }
const show = (ui: React.ReactNode) => render(<NextIntlClientProvider locale="es-MX" messages={messages} timeZone="America/Mexico_City">{ui}</NextIntlClientProvider>);

afterEach(() => act(() => localStorage.clear()));

describe('hidden amounts', () => {
  it('shows amounts by default and a dash when there is none', () => {
    show(<><MoneyText amount="1200.00" /><MoneyText amount={null} /><MoneyText amount="5.00" currency="USD" /></>);
    expect(screen.getByText('$1,200.00')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('USD 5.00')).toBeInTheDocument();
  });

  it('masks every kind of amount once the toggle is on', async () => {
    const { container } = show(<>
      <MaskAmountsToggle />
      <MoneyText amount="1200.00" />
      <Sentence />
      <BarList label="Saldo" color="red" items={[{ key: 'a', label: 'Nómina', value: '200.00' }]} />
      <InstallmentStatus installment={{ id: 'i1', number: 1, month: '2026-12', amount: '400.00', paid_amount: '300.00', overpaid_amount: '10.00', status: 'paid', paid_on: null, source_account_id: null }} />
    </>);
    expect(container).toHaveTextContent('$200.00');
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar montos' }));
    expect(container).not.toHaveTextContent(/\$\d/);
    expect(screen.getByText(`pagado ${messages.privacy.masked}`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mostrar montos' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps an amount visible when asked to', () => {
    localStorage.setItem('mywallets:mask-amounts', 'true');
    show(<MoneyText amount="1200.00" masked={false} />);
    expect(screen.getByText('$1,200.00')).toBeInTheDocument();
  });
});
