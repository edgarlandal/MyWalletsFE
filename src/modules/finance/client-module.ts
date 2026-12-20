import { adjustBalance, createAccount, createTransaction, updateAccount } from './application/use-cases';
import { FinanceWriterHttp } from './infrastructure/finance-writer-http';

const writer = new FinanceWriterHttp();

export const financeClientModule = {
  createAccount: (input: Parameters<typeof createAccount>[1]) => createAccount(writer, input),
  updateAccount: (accountId: string, input: Parameters<typeof updateAccount>[2]) => updateAccount(writer, accountId, input),
  adjustBalance: (accountId: string, input: Parameters<typeof adjustBalance>[2]) => adjustBalance(writer, accountId, input),
  createTransaction: (input: Parameters<typeof createTransaction>[1]) => createTransaction(writer, input),
};
