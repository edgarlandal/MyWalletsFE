import type { FinanceReader } from './ports/finance-reader';
import type { BalanceAdjustmentInput, FinanceWriter, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from './ports/finance-writer';

export const getAccounts = (reader: FinanceReader) => () => reader.getAccounts();
export const getTransactions = (reader: FinanceReader, limit = 50) => () => reader.getTransactions(limit);
export const getDashboardSummary = (reader: FinanceReader) => () => reader.getDashboardSummary();
export const createAccount = (writer: FinanceWriter, input: CreateAccountInput, idempotencyKey: string) => writer.createAccount(input, idempotencyKey);
export const updateAccount = (writer: FinanceWriter, accountId: string, input: UpdateAccountInput) => writer.updateAccount(accountId, input);
export const adjustBalance = (writer: FinanceWriter, accountId: string, input: BalanceAdjustmentInput, idempotencyKey: string) => writer.adjustBalance(accountId, input, idempotencyKey);
export const createTransaction = (writer: FinanceWriter, input: CreateTransactionInput, idempotencyKey: string) => writer.createTransaction(input, idempotencyKey);
