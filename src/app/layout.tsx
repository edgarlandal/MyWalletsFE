import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider } from '@/shared/presentation/query-provider';

export const metadata: Metadata = {
  title: 'MyWallets · Finanzas personales',
  description: 'Tu libro personal de finanzas, claro y al día.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-MX"><body><QueryProvider>{children}</QueryProvider></body></html>;
}
