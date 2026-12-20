import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/shared/infrastructure/config/env';
import { isSameOriginRequest } from '@/shared/infrastructure/http/same-origin';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ detail: 'Origen no permitido.' }, { status: 403 });
  }
  const token = request.cookies.get(env.SESSION_COOKIE_NAME)?.value;
  if (token) {
    // Revoke server-side; 204, 401 or a network failure all end in the same local logout.
    await fetch(`${env.API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
    }).catch(() => undefined);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(env.SESSION_COOKIE_NAME);
  return response;
}
