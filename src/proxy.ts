import { NextRequest, NextResponse } from 'next/server';

const protectedRoutes = ['/dashboard', '/accounts', '/ledger', '/debts', '/monthly-payments', '/notifications', '/settings', '/receivables'];

// request.url carries the bind address (0.0.0.0) under --hostname 0.0.0.0; the Host header is what the browser used.
function redirectTo(request: NextRequest, path: string) {
  const host = request.headers.get('host') ?? request.nextUrl.host;
  return NextResponse.redirect(new URL(path, `${request.nextUrl.protocol}//${host}`));
}

function contentSecurityPolicy(nonce: string) {
  // React's dev build needs eval, and hot reload a websocket.
  const dev = process.env.NODE_ENV === 'development';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function proxy(request: NextRequest) {
  const isProtected = protectedRoutes.some((route) => request.nextUrl.pathname.startsWith(route));
  const hasSession = request.cookies.has(process.env.SESSION_COOKIE_NAME ?? 'mywallets_session');
  if (isProtected && !hasSession) {
    return redirectTo(request, `/login?${new URLSearchParams({ next: request.nextUrl.pathname + request.nextUrl.search })}`);
  }
  if ((request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register') && hasSession) {
    return redirectTo(request, '/dashboard');
  }
  const policy = contentSecurityPolicy(Buffer.from(crypto.randomUUID()).toString('base64'));
  // Next reads the nonce from the request header and adds it to its own scripts.
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = { matcher: ['/((?!api/|_next/static|_next/image|mockServiceWorker.js).*)'] };
