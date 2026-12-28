// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from './proxy';

const visit = (path: string, session = false) => proxy(new NextRequest(`http://wallet.example${path}`, {
  headers: { host: 'wallet.example', ...(session ? { cookie: 'mywallets_session=token' } : {}) },
}));

describe('session redirects', () => {
  it('sends visitors without a session to login and keeps the full destination', () => {
    const location = new URL(visit('/monthly-payments/new?debt=1').headers.get('location') ?? '');
    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('next')).toBe('/monthly-payments/new?debt=1');
  });

  it('sends signed-in users from login to the dashboard', () => {
    expect(visit('/login', true).headers.get('location')).toBe('http://wallet.example/dashboard');
  });
});

describe('content security policy', () => {
  const policy = () => visit('/login').headers.get('Content-Security-Policy') ?? '';
  const nonce = (value: string) => /'nonce-([^']+)'/.exec(value)?.[1];

  it('uses a new nonce on every response and hands the same one to the renderer', () => {
    const response = visit('/login');
    const sent = response.headers.get('Content-Security-Policy');
    expect(nonce(sent ?? '')).toBeTruthy();
    expect(response.headers.get('x-middleware-request-content-security-policy')).toBe(sent);
    expect(nonce(policy())).not.toBe(nonce(policy()));
  });

  it('allows no inline or eval scripts outside development', () => {
    const scripts = policy().split(';').find((directive) => directive.trim().startsWith('script-src')) ?? '';
    expect(scripts).toContain("'strict-dynamic'");
    expect(scripts).not.toContain('unsafe');
  });
});
