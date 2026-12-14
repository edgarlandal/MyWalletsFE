import type { NextRequest } from 'next/server';

/** Match against the inbound host. Next's internal URL can use its bind address (0.0.0.0). */
export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') === 'same-origin';

  try {
    const originUrl = new URL(origin);
    // Prefer the public host supplied by the reverse proxy. In Docker, `host`
    // may refer to the container's bind address rather than the browser origin.
    const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
      ?? request.headers.get('host')
      ?? request.nextUrl.host;
    const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
      ?? request.nextUrl.protocol.replace(':', '');

    return originUrl.host === host && originUrl.protocol === `${protocol}:`;
  } catch {
    return false;
  }
}
