import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/shared/infrastructure/config/env';
import { isSameOriginRequest } from '@/shared/infrastructure/http/same-origin';
import { UPSTREAM_TIMEOUT_MS } from '@/shared/infrastructure/http/server-api';

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const method = request.method.toUpperCase();
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  if (unsafe && !isSameOriginRequest(request)) {
    return NextResponse.json({ detail: 'Origen no permitido.' }, { status: 403 });
  }

  // Segments arrive decoded: "..%2f..%2fdocs" would otherwise leave /api/v1.
  if (path.some((segment) => segment === '' || segment === '.' || segment === '..' || /[/\\]/.test(segment))) {
    return NextResponse.json({ detail: 'Ruta no válida.' }, { status: 400 });
  }

  const sessionName = env.SESSION_COOKIE_NAME;
  const token = request.cookies.get(sessionName)?.value;
  const isLogin = path.join('/') === 'auth/login';
  const isRegister = path.join('/') === 'auth/register';
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
  const headers = new Headers({ Accept: 'application/json', 'X-Request-ID': requestId });
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('Content-Type', contentType);
  // The API requires it on creates (cards, debts, payments); without it every POST is a 422.
  const idempotencyKey = request.headers.get('idempotency-key');
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
  // Each trusted proxy appends the address it saw; anything further left is written by the client and can be forged.
  const clientIp = env.TRUSTED_PROXY_COUNT > 0 && request.headers.get('x-forwarded-for')?.split(',').at(-env.TRUSTED_PROXY_COUNT)?.trim();
  if (clientIp) headers.set('X-Forwarded-For', clientIp);
  if (token && !isLogin && !isRegister) headers.set('Authorization', `Bearer ${token}`);

  let upstream: Response;
  try {
    upstream = await fetch(`${env.API_BASE_URL}/api/v1/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`, {
      method,
      headers,
      body: unsafe ? await request.arrayBuffer() : null,
      cache: 'no-store',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return NextResponse.json({ detail: 'El servicio tardó demasiado. Revisa si el cambio se guardó antes de repetirlo.' }, { status: 504 });
    }
    return NextResponse.json({ detail: 'No se pudo conectar con el servicio financiero.' }, { status: 502 });
  }

  const responseHeaders = new Headers();
  const responseType = upstream.headers.get('content-type');
  if (responseType) responseHeaders.set('Content-Type', responseType);
  responseHeaders.set('Cache-Control', 'no-store');
  responseHeaders.set('X-Request-ID', requestId);
  let response = new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  if (isLogin && upstream.ok) {
    const result = await upstream.clone().json() as { access_token?: string };
    if (result.access_token) {
      response = NextResponse.json({ ok: true }, { status: upstream.status, headers: responseHeaders });
      response.cookies.set(sessionName, result.access_token, {
        httpOnly: true, secure: env.SESSION_COOKIE_SECURE === 'true', sameSite: 'lax',
        path: '/', maxAge: 15 * 60,
      });
    } else {
      return NextResponse.json({ detail: 'El servicio no devolvió una sesión válida.' }, { status: 502 });
    }
  }
  if (upstream.status === 401) response.cookies.delete(sessionName);
  return response;
}

export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE };
