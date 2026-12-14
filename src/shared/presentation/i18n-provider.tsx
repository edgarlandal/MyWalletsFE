'use client';

import { NextIntlClientProvider } from 'next-intl';
import messages from '@/shared/i18n/messages/es-MX.json';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  return <NextIntlClientProvider locale="es-MX" messages={messages}>{children}</NextIntlClientProvider>;
}
