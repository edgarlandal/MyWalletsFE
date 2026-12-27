import { NextRequest, NextResponse } from 'next/server';

const protectedRoutes = ['/dashboard', '/accounts', '/ledger', '/debts', '/notifications', '/settings', '/receivables'];

// request.url carries the bind address (0.0.0.0) under --hostname 0.0.0.0; the Host header is what the browser used.
function redirectTo(request: NextRequest, path: string) {
  const host = request.headers.get('host') ?? request.nextUrl.host;
  return NextResponse.redirect(new URL(path, `${request.nextUrl.protocol}//${host}`));
}

export function proxy(request: NextRequest) {
  const isProtected = protectedRoutes.some((route) => request.nextUrl.pathname.startsWith(route));
  const hasSession = request.cookies.has(process.env.SESSION_COOKIE_NAME ?? 'mywallets_session');
  if (isProtected && !hasSession) {
    return redirectTo(request, `/login?${new URLSearchParams({ next: request.nextUrl.pathname })}`);
  }
  if ((request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register') && hasSession) {
    return redirectTo(request, '/dashboard');
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*', '/accounts/:path*', '/ledger/:path*', '/debts/:path*', '/notifications/:path*', '/settings/:path*', '/receivables/:path*', '/login', '/register'] };
