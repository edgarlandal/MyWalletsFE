import type { components, paths } from '@/shared/infrastructure/api-types/schema';

export type Account = components['schemas']['AccountResponse'];
export type Transaction = components['schemas']['TransactionResponse'];
export type CreateAccountInput = components['schemas']['AccountCreateRequest'];
export type CreateTransactionInput = components['schemas']['TransactionCreateRequest'];
type WithoutNull<T> = { [Key in keyof T]?: Exclude<T[Key], null> };
export type BalanceAdjustmentInput = components['schemas']['BalanceAdjustmentRequest'];
export type UpdateAccountInput = WithoutNull<components['schemas']['AccountUpdateRequest']>;
export type DashboardSummary = paths['/api/v1/dashboard/summary']['get']['responses'][200]['content']['application/json'] & {
  currency: string; account_count: string; cash_balance: string; estimated_daily_yield: string;
};
