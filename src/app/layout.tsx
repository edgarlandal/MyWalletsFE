import type { Metadata } from 'next';
import { connection } from 'next/server';
import './globals.css';
import { QueryProvider } from '@/shared/presentation/query-provider';
import { I18nProvider } from '@/shared/presentation/i18n-provider';
import { MockApiProvider } from '@/shared/presentation/mock-api-provider';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: 'MyWallets · Finanzas personales',
  description: 'Tu libro personal de finanzas, claro y al día.',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Static pages are built without a request, so their scripts would lack the CSP nonce (see src/proxy.ts).
  await connection();
  return <html lang="es-MX"><body><MockApiProvider><NuqsAdapter><I18nProvider><QueryProvider>{children}</QueryProvider><Toaster position="top-center" containerAriaLabel="Avisos" toastOptions={{ className: 'app-toast' }} /></I18nProvider></NuqsAdapter></MockApiProvider></body></html>;
}
