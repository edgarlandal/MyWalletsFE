import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type { Receivable, ReceivableInput, ReceivableList, ReceivablePaymentInput } from '../application/contracts';
import type { ReceivablesGateway } from '../application/ports';

const base = 'receivables';
const id = encodeURIComponent;
const post = (body: unknown, idempotencyKey: string): RequestInit => ({ method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(body) });

export class HttpReceivablesGateway implements ReceivablesGateway {
  list() { return apiRequest<ReceivableList>(base); }
  async totalDebt() { return (await apiRequest<{ total_balance: string }>('debts/summary')).total_balance; }
  create(input: ReceivableInput, idempotencyKey: string) { return apiRequest<Receivable>(base, post(input, idempotencyKey)); }
  pay(receivableId: string, input: ReceivablePaymentInput, idempotencyKey: string) { return apiRequest<Receivable>(`${base}/${id(receivableId)}/payments`, post(input, idempotencyKey)); }
  remove(receivableId: string) { return apiRequest<void>(`${base}/${id(receivableId)}`, { method: 'DELETE' }); }
}
