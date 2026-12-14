import type { FinanceReader } from './ports/finance-reader';
import type { FinanceWriter, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from './ports/finance-writer';

export const getAccounts = (reader: FinanceReader) => () => reader.getAccounts();
export const getTransactions = (reader: FinanceReader, limit = 50) => () => reader.getTransactions(limit);
export const getDashboardSummary = (reader: FinanceReader) => () => reader.getDashboardSummary();
export const createAccount = (writer: FinanceWriter, input: CreateAccountInput) => writer.createAccount(input);
export const updateAccount = (writer: FinanceWriter, accountId: string, input: UpdateAccountInput) => writer.updateAccount(accountId, input);
export const createTransaction = (writer: FinanceWriter, input: CreateTransactionInput) => writer.createTransaction(input);
