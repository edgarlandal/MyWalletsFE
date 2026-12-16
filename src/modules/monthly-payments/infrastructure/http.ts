export function queryString(values: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== '') query.set(key, String(value));
  const result = query.toString();
  return result ? `?${result}` : '';
}

export function jsonRequest(method: 'POST' | 'PATCH', body: unknown, options: { idempotencyKey?: string; signal?: AbortSignal } = {}): RequestInit {
  const init: RequestInit = { method, body: JSON.stringify(body) };
  if (options.idempotencyKey) init.headers = { 'Idempotency-Key': options.idempotencyKey };
  if (options.signal) init.signal = options.signal;
  return init;
}

export const segment = encodeURIComponent;
