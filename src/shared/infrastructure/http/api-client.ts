import { AppError, type AppErrorKind } from '@/shared/domain/errors';

const statusKinds: Record<number, AppErrorKind> = {
  400: 'validation', 401: 'unauthorized', 403: 'forbidden', 404: 'notFound',
  409: 'conflict', 422: 'validation', 429: 'rateLimited',
};

/** Error body every backend endpoint returns. */
export type ApiError = {
  code: 'unauthorized' | 'conflict' | 'validation_error' | 'not_found' | 'forbidden' | (string & {});
  message: string;
  fields?: { field: string; message: string }[];
  request_id?: string;
};

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  // new Headers() keeps entries from a Headers instance; spreading one would drop them (e.g. Idempotency-Key).
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  try {
    response = await fetch(`/api/v1/${path.replace(/^\//, '')}`, { ...init, headers, cache: 'no-store' });
  } catch (error) {
    // A superseded request (e.g. a stale preview) is not a connection failure. Checked by name: DOMException may come from another realm.
    if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError') throw error;
    throw new AppError('network', 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
  }

  if (!response.ok) {
    // Expired/revoked session: the BFF already cleared the cookie. A login 401 means bad credentials instead.
    if (response.status === 401 && path.replace(/^\//, '') !== 'auth/login' && typeof window !== 'undefined') {
      // Route handler, not a page: a full load also drops every cached query of the old session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/api/session-expired');
    }
    const body: unknown = await response.json().catch(() => null);
    const payload = typeof body === 'object' && body !== null ? body as Record<string, unknown> : {};
    const detail = typeof payload.message === 'string' ? payload.message
      : typeof payload.detail === 'string' ? payload.detail
      : 'Ocurrió un error al procesar la solicitud.';
    const fields = Array.isArray(payload.fields)
      ? payload.fields.filter((field): field is { field: string; message: string } =>
        typeof field === 'object' && field !== null && 'field' in field && 'message' in field
        && typeof field.field === 'string' && typeof field.message === 'string')
      : [];
    const requestId = typeof payload.request_id === 'string' ? payload.request_id : response.headers.get('x-request-id') ?? undefined;
    const message = response.status >= 500 && requestId ? `${detail} Referencia: ${requestId}` : detail;
    const code = typeof payload.code === 'string' ? payload.code : undefined;
    throw new AppError(statusKinds[response.status] ?? 'server', message, response.status, fields, requestId, code);
  }
  // 204 No Content (archive, void, notification read/snooze) has no body to parse.
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
