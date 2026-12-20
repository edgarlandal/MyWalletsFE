import { NextRequest, NextResponse } from 'next/server';

const protectedRoutes = ['/dashboard', '/accounts', '/ledger', '/debts', '/notifications', '/settings'];

export function proxy(request: NextRequest) {
  const isProtected = protectedRoutes.some((route) => request.nextUrl.pathname.startsWith(route));
  const hasSession = request.cookies.has(process.env.SESSION_COOKIE_NAME ?? 'mywallets_session');
  if (isProtected && !hasSession) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  if ((request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register') && hasSession) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*', '/accounts/:path*', '/ledger/:path*', '/debts/:path*', '/notifications/:path*', '/settings/:path*', '/login', '/register'] };
