import type { BalanceAdjustmentInput, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../contracts';
import type { Account, Transaction } from '../contracts';

export type { BalanceAdjustmentInput, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../contracts';

export interface FinanceWriter {
  createAccount(input: CreateAccountInput, idempotencyKey: string): Promise<Account>;
  updateAccount(accountId: string, input: UpdateAccountInput): Promise<Account>;
  adjustBalance(accountId: string, input: BalanceAdjustmentInput, idempotencyKey: string): Promise<Account>;
  createTransaction(input: CreateTransactionInput, idempotencyKey: string): Promise<Transaction>;
}
