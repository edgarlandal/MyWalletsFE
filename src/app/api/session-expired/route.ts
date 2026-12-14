import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/shared/infrastructure/config/env';

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/login', request.url));
  response.cookies.delete(env.SESSION_COOKIE_NAME);
  return response;
}
