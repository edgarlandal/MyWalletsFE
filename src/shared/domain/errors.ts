export type AppErrorKind = 'validation' | 'unauthorized' | 'forbidden' | 'notFound' | 'conflict' | 'rateLimited' | 'server' | 'network';

export class AppError extends Error {
  constructor(readonly kind: AppErrorKind, message: string, readonly status?: number) {
    super(message);
    this.name = 'AppError';
  }
}
