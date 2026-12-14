import type { Account, Transaction } from '../application/contracts';
import type { FinanceWriter, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../application/ports/finance-writer';
import { apiRequest } from '@/shared/infrastructure/http/api-client';

export class FinanceWriterHttp implements FinanceWriter {
  createAccount(input: CreateAccountInput) { return apiRequest<Account>('accounts', { method: 'POST', body: JSON.stringify(input) }); }
  updateAccount(accountId: string, input: UpdateAccountInput) {
    return apiRequest<Account>(`accounts/${encodeURIComponent(accountId)}`, { method: 'PATCH', body: JSON.stringify(input) });
  }
  createTransaction(input: CreateTransactionInput) { return apiRequest<Transaction>('transactions', { method: 'POST', body: JSON.stringify(input) }); }
}
