import type { Money } from '@/shared/domain/money';
import type { AccountRuleCode } from '../errors';

/** Read-only view of a debt account, owned by the Debts module. */
export type AccountOption = {
  id: string;
  name: string;
  currency: string;
  /** Credit limit; null for loans, which have none. */
  credit_total: Money | null;
  total_debt: Money;
  monthly_payment: Money;
  /** As the API reports it; never derived in the client. */
  available_credit: Money | null;
  version: number;
};

/** Account effect reported by the API (estimated in previews, applied in writes). */
export type AccountAdjustment = {
  debt_id: string;
  account_name: string;
  credit_total: Money | null;
  total_debt_before: Money;
  total_debt_after: Money;
  monthly_payment_before: Money;
  monthly_payment_after: Money;
  available_credit_after: Money | null;
};

export type BlockingReason = { code: AccountRuleCode; message: string };
