import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type { Receivable, ReceivableInput, ReceivableList, ReceivablePaymentInput } from '../application/contracts';
import type { ReceivablesGateway } from '../application/ports';

const base = 'receivables';
const id = encodeURIComponent;
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

export class HttpReceivablesGateway implements ReceivablesGateway {
  list() { return apiRequest<ReceivableList>(base); }
  async totalDebt() { return (await apiRequest<{ total_balance: string }>('debts/summary')).total_balance; }
  create(input: ReceivableInput) { return apiRequest<Receivable>(base, post(input)); }
  pay(receivableId: string, input: ReceivablePaymentInput) { return apiRequest<Receivable>(`${base}/${id(receivableId)}/payments`, post(input)); }
  remove(receivableId: string) { return apiRequest<void>(`${base}/${id(receivableId)}`, { method: 'DELETE' }); }
}
