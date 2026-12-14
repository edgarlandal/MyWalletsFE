import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/shared/infrastructure/config/env';
import { isSameOriginRequest } from '@/shared/infrastructure/http/same-origin';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ detail: 'Origen no permitido.' }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(env.SESSION_COOKIE_NAME);
  return response;
}
