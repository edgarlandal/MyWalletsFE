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
