import type { BalanceAdjustmentInput, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../contracts';
import type { Account, Transaction } from '../contracts';

export type { BalanceAdjustmentInput, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../contracts';

export interface FinanceWriter {
  createAccount(input: CreateAccountInput): Promise<Account>;
  updateAccount(accountId: string, input: UpdateAccountInput): Promise<Account>;
  adjustBalance(accountId: string, input: BalanceAdjustmentInput): Promise<Account>;
  createTransaction(input: CreateTransactionInput): Promise<Transaction>;
}
