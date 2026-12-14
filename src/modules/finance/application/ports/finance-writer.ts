import type { CreateAccountInput, CreateTransactionInput } from '../contracts';
import type { Account, Transaction } from '../contracts';

export type { CreateAccountInput, CreateTransactionInput } from '../contracts';

export interface FinanceWriter {
  createAccount(input: CreateAccountInput): Promise<Account>;
  createTransaction(input: CreateTransactionInput): Promise<Transaction>;
}
