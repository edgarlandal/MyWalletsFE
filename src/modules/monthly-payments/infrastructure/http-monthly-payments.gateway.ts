import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type {
  CalendarMonth, DebtOption, DeferralPlanInput, InstallmentPaymentInput, InstallmentUpdateInput, ManualPlanInput,
  MonthPaymentInput, Plan, PlanFilters, PurchasePlanInput, SourceAccount,
} from '../application/contracts';
import type { MonthlyPaymentsGateway } from '../application/ports';

const base = 'monthly-payments';
const id = encodeURIComponent;
const send = (method: 'POST' | 'PATCH', body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });
const create = (body: unknown, idempotencyKey: string): RequestInit => ({ ...send('POST', body), headers: { 'Idempotency-Key': idempotencyKey } });

function query(values: Record<string, string | undefined>) {
  const params = new URLSearchParams(Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** Follows next_cursor (the next offset) so the selector lists every active card and debt, not only the first page. */
async function readAll(collection: 'cards' | 'debts') {
  const items: DebtOption[] = [];
  let offset: string | undefined;
  do {
    const page = await apiRequest<{ items: DebtOption[]; next_cursor: string | null }>(`${collection}${query({ status: 'active', limit: '100', offset })}`);
    items.push(...page.items);
    offset = page.next_cursor ?? undefined;
  } while (offset);
  return items;
}

export class HttpMonthlyPaymentsGateway implements MonthlyPaymentsGateway {
  async debtOptions() { return (await Promise.all([readAll('cards'), readAll('debts')])).flat(); }
  async accounts() { return (await apiRequest<SourceAccount[]>('accounts')).filter((account) => !account.is_archived); }
  calendar(from: string, to: string, debtId?: string) { return apiRequest<CalendarMonth[]>(`${base}/calendar${query({ from, to, debt_id: debtId })}`); }
  plans(filters: PlanFilters) { return apiRequest<Plan[]>(`${base}/plans${query(filters)}`); }
  plan(planId: string) { return apiRequest<Plan>(`${base}/plans/${id(planId)}`); }
  createManual(input: ManualPlanInput, idempotencyKey: string) { return apiRequest<Plan>(`${base}/plans/manual`, create(input, idempotencyKey)); }
  createPurchase(input: PurchasePlanInput, idempotencyKey: string) { return apiRequest<Plan>(`${base}/plans/purchase`, create(input, idempotencyKey)); }
  createDeferral(input: DeferralPlanInput, idempotencyKey: string) { return apiRequest<Plan>(`${base}/plans/deferral`, create(input, idempotencyKey)); }
  payInstallment(installmentId: string, input: InstallmentPaymentInput) { return apiRequest<Plan>(`${base}/installments/${id(installmentId)}/payment`, send('POST', input)); }
  payMonth(debtId: string, month: string, input: MonthPaymentInput) { return apiRequest<Plan[]>(`${base}/debts/${id(debtId)}/months/${id(month)}/payment`, send('POST', input)); }
  unpayInstallment(installmentId: string) { return apiRequest<void>(`${base}/installments/${id(installmentId)}/payment`, { method: 'DELETE' }); }
  updateInstallment(installmentId: string, input: InstallmentUpdateInput) { return apiRequest<Plan>(`${base}/installments/${id(installmentId)}`, send('PATCH', input)); }
  cancelPlan(planId: string) { return apiRequest<void>(`${base}/plans/${id(planId)}`, { method: 'DELETE' }); }
}
