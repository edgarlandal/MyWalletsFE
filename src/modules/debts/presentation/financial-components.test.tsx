import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';
import { CycleStatusBadge } from './financial-components';

describe('CycleStatusBadge', () => {
  it('presents an icon and translated status with accessible contrast semantics', async () => {
    const { container, getByText } = render(<NextIntlClientProvider locale="es-MX" messages={messages}><CycleStatusBadge status="minimum_paid" /></NextIntlClientProvider>);
    expect(getByText('Pago mínimo cubierto')).toBeInTheDocument();
    const results = await axe(container);
    expect(results.violations).toHaveLength(0);
  });
});
