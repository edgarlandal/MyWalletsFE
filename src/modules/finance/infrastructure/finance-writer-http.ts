import type { Account, Transaction } from '../application/contracts';
import type { BalanceAdjustmentInput, FinanceWriter, CreateAccountInput, CreateTransactionInput, UpdateAccountInput } from '../application/ports/finance-writer';
import { apiRequest } from '@/shared/infrastructure/http/api-client';

const post = (body: unknown, idempotencyKey: string): RequestInit => ({ method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(body) });

export class FinanceWriterHttp implements FinanceWriter {
  createAccount(input: CreateAccountInput, idempotencyKey: string) { return apiRequest<Account>('accounts', post(input, idempotencyKey)); }
  updateAccount(accountId: string, input: UpdateAccountInput) {
    return apiRequest<Account>(`accounts/${encodeURIComponent(accountId)}`, { method: 'PATCH', body: JSON.stringify(input) });
  }
  adjustBalance(accountId: string, input: BalanceAdjustmentInput, idempotencyKey: string) {
    return apiRequest<Account>(`accounts/${encodeURIComponent(accountId)}/balance-adjustments`, post(input, idempotencyKey));
  }
  createTransaction(input: CreateTransactionInput, idempotencyKey: string) { return apiRequest<Transaction>('transactions', post(input, idempotencyKey)); }
}
