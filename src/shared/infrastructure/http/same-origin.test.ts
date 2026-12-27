// @vitest-environment node
import { expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { isSameOriginRequest } from './same-origin';

const check = (headers: Record<string, string>) =>
  isSameOriginRequest(new NextRequest('http://localhost:3000/api/v1/debts', { method: 'POST', headers: { host: 'localhost:3000', ...headers } }));

it('accepts the app origin, also behind a reverse proxy', () => {
  expect(check({ origin: 'http://localhost:3000' })).toBe(true);
  expect(check({ origin: 'https://wallet.example', 'x-forwarded-host': 'wallet.example', 'x-forwarded-proto': 'https' })).toBe(true);
  expect(check({ 'sec-fetch-site': 'same-origin' })).toBe(true);
});

it.each<Record<string, string>>([
  { origin: 'https://evil.example' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }, {},
])('rejects %j', (headers) => expect(check(headers)).toBe(false));
