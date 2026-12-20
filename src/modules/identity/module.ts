import { login, registerAndLogin } from './application/auth-use-cases';
import { IdentityHttpGateway } from './infrastructure/identity-http-gateway';

const gateway = new IdentityHttpGateway();

export const identityModule = {
  login: (credentials: Parameters<typeof login>[1]) => login(gateway, credentials),
  registerAndLogin: (credentials: Parameters<typeof registerAndLogin>[1]) => registerAndLogin(gateway, credentials),
  changePassword: (newPassword: string) => gateway.changePassword(newPassword),
};
