export type AppErrorKind = 'validation' | 'unauthorized' | 'forbidden' | 'notFound' | 'conflict' | 'rateLimited' | 'server' | 'network';
export type AppErrorField = { field: string; message: string };

export class AppError extends Error {
  constructor(
    readonly kind: AppErrorKind,
    message: string,
    readonly status?: number,
    readonly fields: AppErrorField[] = [],
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
