import type { Credentials, IdentityGateway } from '../application/auth-use-cases';
import { apiRequest } from '@/shared/infrastructure/http/api-client';

export class IdentityHttpGateway implements IdentityGateway {
  async register(credentials: Credentials) {
    await apiRequest('auth/register', { method: 'POST', body: JSON.stringify(credentials) });
  }

  async login(credentials: Credentials) {
    await apiRequest('auth/login', { method: 'POST', body: JSON.stringify(credentials) });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    await apiRequest('auth/change-password', { method: 'POST', body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }) });
  }
}
