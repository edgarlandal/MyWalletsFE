// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';

afterEach(() => vi.unstubAllGlobals());

it('forwards Idempotency-Key and the session token to the API', async () => {
  const upstream = vi.fn().mockResolvedValue(Response.json({ id: 'card-1' }, { status: 201 }));
  vi.stubGlobal('fetch', upstream);
  const request = new NextRequest('http://localhost:3000/api/v1/cards', {
    method: 'POST',
    body: '{}',
    headers: {
      origin: 'http://localhost:3000', host: 'localhost:3000', 'content-type': 'application/json',
      'idempotency-key': 'key-12345678', cookie: 'mywallets_session=token-abc',
    },
  });

  const response = await POST(request, { params: Promise.resolve({ path: ['cards'] }) });

  expect(response.status).toBe(201);
  const headers = upstream.mock.calls[0]?.[1]?.headers as Headers;
  expect(headers.get('Idempotency-Key')).toBe('key-12345678');
  expect(headers.get('Authorization')).toBe('Bearer token-abc');
});

function post(path: string[]) {
  const request = new NextRequest('http://localhost:3000/api/v1/x', {
    method: 'POST', body: '{}', headers: { origin: 'http://localhost:3000', host: 'localhost:3000' },
  });
  return POST(request, { params: Promise.resolve({ path }) });
}

it.each([[['..', '..', 'docs']], [['auth', '.', 'login']], [['../../docs']], [['a\\b']], [['']]])('rejects the path %j without calling the API', async (path) => {
  const upstream = vi.fn();
  vi.stubGlobal('fetch', upstream);
  expect((await post(path)).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
});

it('encodes each path segment', async () => {
  const upstream = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal('fetch', upstream);
  await post(['cards', 'id con espacio?x=1']);
  expect(upstream.mock.calls[0]?.[0]).toMatch(/\/api\/v1\/cards\/id%20con%20espacio%3Fx%3D1$/);
});

it('answers 504 when the API takes too long', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('', 'TimeoutError')));
  expect((await post(['debts'])).status).toBe(504);
});

it('answers 502 when the API cannot be reached', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
  expect((await post(['debts'])).status).toBe(502);
});

it('rejects writes from another origin without calling the API', async () => {
  const upstream = vi.fn();
  vi.stubGlobal('fetch', upstream);
  const request = new NextRequest('http://localhost:3000/api/v1/debts', { method: 'POST', body: '{}', headers: { origin: 'https://evil.example', host: 'localhost:3000' } });
  expect((await POST(request, { params: Promise.resolve({ path: ['debts'] }) })).status).toBe(403);
  expect(upstream).not.toHaveBeenCalled();
});

it('keeps the login token in an HttpOnly cookie and out of the body', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ access_token: 'secret-token' })));
  const response = await post(['auth', 'login']);
  expect(await response.json()).toEqual({ ok: true });
  expect(response.headers.get('set-cookie')).toMatch(/^mywallets_session=secret-token;.*HttpOnly/i);
});

it('rejects a login response without a token', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({})));
  expect((await post(['auth', 'login'])).status).toBe(502);
});

it('clears the session cookie when the API answers 401', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({}, { status: 401 })));
  const response = await post(['debts']);
  expect(response.status).toBe(401);
  expect(response.headers.get('set-cookie')).toMatch(/^mywallets_session=;/);
});
