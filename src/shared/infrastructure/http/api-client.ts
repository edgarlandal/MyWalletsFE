import { AppError, type AppErrorKind } from '@/shared/domain/errors';

const statusKinds: Record<number, AppErrorKind> = {
  400: 'validation', 401: 'unauthorized', 403: 'forbidden', 404: 'notFound',
  409: 'conflict', 422: 'validation', 429: 'rateLimited',
};

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1/${path.replace(/^\//, '')}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      cache: 'no-store',
    });
  } catch {
    throw new AppError('network', 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const detail = typeof body === 'object' && body !== null && 'detail' in body
      ? String((body as { detail: unknown }).detail)
      : 'Ocurrió un error al procesar la solicitud.';
    const requestId = response.headers.get('x-request-id');
    const message = response.status >= 500 && requestId ? `${detail} Referencia: ${requestId}` : detail;
    throw new AppError(statusKinds[response.status] ?? 'server', message, response.status);
  }
  return response.json() as Promise<T>;
}
