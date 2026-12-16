import type { AccountOption } from '../../domain/entities/account';
import type { ManualChargeInput, ManualChargeUpdateInput, MonthView, MonthlyItem, Payment, PaymentInput, Projection } from '../../domain/entities/month';
import type { Plan, PlanFilters, PlanInput, PlanInstallment, PlanPreview, PlanUpdateInput } from '../../domain/entities/plan';

export type Page<T> = { items: T[]; next_cursor: string | null; total: number };

export interface PlanReader {
  list(filters: PlanFilters): Promise<Page<Plan>>;
  get(planId: string): Promise<Plan>;
  installments(planId: string): Promise<PlanInstallment[]>;
}

export interface PlanWriter {
  /** Never persisted; `signal` lets a newer preview cancel an older one. */
  preview(input: PlanInput, signal?: AbortSignal): Promise<PlanPreview>;
  create(input: PlanInput, idempotencyKey: string): Promise<Plan>;
  update(planId: string, input: PlanUpdateInput): Promise<Plan>;
  cancel(planId: string, version: number): Promise<Plan>;
  settle(planId: string, version: number): Promise<Plan>;
}

export interface MonthReader {
  month(month: string, debtId?: string): Promise<MonthView>;
  summary(from: string, to: string): Promise<Projection>;
  upcoming(days: number): Promise<MonthlyItem[]>;
}

export interface PaymentWriter {
  register(itemId: string, input: PaymentInput, idempotencyKey: string): Promise<Payment>;
  void(itemId: string, paymentId: string): Promise<Payment>;
}

export interface ManualChargeWriter {
  create(input: ManualChargeInput, idempotencyKey: string): Promise<MonthlyItem>;
  update(chargeId: string, input: ManualChargeUpdateInput): Promise<MonthlyItem>;
  void(chargeId: string): Promise<MonthlyItem>;
}

/** Read-only port over the Debts public API (GET /debts). This module never edits an account. */
export interface AccountOptionsReader {
  list(): Promise<AccountOption[]>;
}
