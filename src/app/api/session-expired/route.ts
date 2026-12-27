import { NextResponse } from 'next/server';
import { env } from '@/shared/infrastructure/config/env';

export async function GET() {
  // Relative Location: request.url is http://0.0.0.0:3000 when bound with --hostname 0.0.0.0.
  const response = new NextResponse(null, { status: 307, headers: { Location: '/login' } });
  response.cookies.delete(env.SESSION_COOKIE_NAME);
  return response;
}
