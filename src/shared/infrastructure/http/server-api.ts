import { cookies } from 'next/headers';
import { env } from '@/shared/infrastructure/config/env';

export async function serverApi<T>(path: string): Promise<T> {
  const token = (await cookies()).get(env.SESSION_COOKIE_NAME)?.value;
  const response = await fetch(`${env.API_BASE_URL}/api/v1/${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: 'no-store',
  });
  if (!response.ok) throw new Error(response.status === 401 ? 'SESSION_EXPIRED' : 'API_UNAVAILABLE');
  return response.json() as Promise<T>;
}
