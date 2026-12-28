export type Credentials = { email: string; password: string };

export interface IdentityGateway {
  register(credentials: Credentials): Promise<void>;
  login(credentials: Credentials): Promise<void>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
}

export async function registerAndLogin(gateway: IdentityGateway, credentials: Credentials): Promise<void> {
  await gateway.register(credentials);
  await gateway.login(credentials);
}

export function login(gateway: IdentityGateway, credentials: Credentials): Promise<void> {
  return gateway.login(credentials);
}
