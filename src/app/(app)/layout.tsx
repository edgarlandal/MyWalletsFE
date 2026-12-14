import { redirect } from 'next/navigation';
import { AppShell } from '@/shared/presentation/app-shell';
import { serverApi } from '@/shared/infrastructure/http/server-api';

type User = { id: string; email: string };

export default async function AuthenticatedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let user: User;
  if (process.env.NEXT_PUBLIC_USE_MOCKS === 'true') {
    user = { id: 'demo-user', email: 'demo@example.test' };
  } else try {
    user = await serverApi<User>('auth/me');
  } catch (error) {
    if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired');
    throw error;
  }
  return <AppShell email={user.email}>{children}</AppShell>;
}
