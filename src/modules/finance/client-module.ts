import { createAccount, createTransaction } from './application/use-cases';
import { FinanceWriterHttp } from './infrastructure/finance-writer-http';

const writer = new FinanceWriterHttp();

export const financeClientModule = {
  createAccount: (input: Parameters<typeof createAccount>[1]) => createAccount(writer, input),
  createTransaction: (input: Parameters<typeof createTransaction>[1]) => createTransaction(writer, input),
};
