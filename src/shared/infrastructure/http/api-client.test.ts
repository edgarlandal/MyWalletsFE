import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from './api-client';

const assign = vi.fn();

function respond(status: number) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ code: 'unauthorized', message: 'Credenciales inválidas', fields: [] }, { status })));
  vi.stubGlobal('location', { assign });
}

afterEach(() => { vi.unstubAllGlobals(); assign.mockReset(); });

describe('apiRequest 401 handling', () => {
  it('sends an expired session to login', async () => {
    respond(401);
    await expect(apiRequest('debts')).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(assign).toHaveBeenCalledWith('/api/session-expired');
  });

  it('keeps the user on the form when login credentials are wrong', async () => {
    respond(401);
    await expect(apiRequest('auth/login', { method: 'POST' })).rejects.toMatchObject({ message: 'Credenciales inválidas' });
    expect(assign).not.toHaveBeenCalled();
  });
});
