import type { Account, Transaction } from '../application/contracts';
import type { BalanceAdjustmentInput, FinanceWriter, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../application/ports/finance-writer';
import { apiRequest } from '@/shared/infrastructure/http/api-client';

export class FinanceWriterHttp implements FinanceWriter {
  createAccount(input: CreateAccountInput) { return apiRequest<Account>('accounts', { method: 'POST', body: JSON.stringify(input) }); }
  updateAccount(accountId: string, input: UpdateAccountInput) {
    return apiRequest<Account>(`accounts/${encodeURIComponent(accountId)}`, { method: 'PATCH', body: JSON.stringify(input) });
  }
  adjustBalance(accountId: string, input: BalanceAdjustmentInput) {
    return apiRequest<Account>(`accounts/${encodeURIComponent(accountId)}/balance-adjustments`, { method: 'POST', body: JSON.stringify(input) });
  }
  createTransaction(input: CreateTransactionInput) { return apiRequest<Transaction>('transactions', { method: 'POST', body: JSON.stringify(input) }); }
}
