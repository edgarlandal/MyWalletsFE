import type { components, paths } from '@/shared/infrastructure/api-types/schema';

export type Account = components['schemas']['AccountResponse'];
export type Transaction = components['schemas']['TransactionResponse'];
export type CreateAccountInput = components['schemas']['AccountCreate'];
export type CreateTransactionInput = components['schemas']['TransactionCreate'];
type WithoutNull<T> = { [Key in keyof T]?: Exclude<T[Key], null> };
export type BalanceAdjustmentInput = components['schemas']['BalanceAdjustment'];
export type UpdateAccountInput = WithoutNull<components['schemas']['AccountUpdate']>;
export type DashboardSummary = paths['/api/v1/dashboard/summary']['get']['responses'][200]['content']['application/json'] & {
  currency: string; account_count: string; cash_balance: string; estimated_daily_yield: string;
};
