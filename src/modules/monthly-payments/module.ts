import type { ManualChargeInput, ManualChargeUpdateInput, PaymentInput, ProjectionLength } from './domain/entities/month';
import type { PlanFilters, PlanInput, PlanUpdateInput } from './domain/entities/plan';
import type { YearMonth } from './domain/value-objects/year-month';
import * as useCases from './application/use-cases';
import { HttpAccountOptionsReader } from './infrastructure/http-account-options.reader';
import { HttpManualChargeRepository, HttpMonthRepository, HttpPaymentRepository, HttpPlanRepository } from './infrastructure/http-monthly-payments.repository';
import { monthlyPaymentsKeys, moneyWriteInvalidations } from './infrastructure/query-keys';

/** Composition root: the only place that knows the HTTP adapters. Presentation imports this, never infrastructure. */
const plans = new HttpPlanRepository();
const months = new HttpMonthRepository();
const payments = new HttpPaymentRepository();
const charges = new HttpManualChargeRepository();
const accounts = new HttpAccountOptionsReader();

export const monthlyPaymentsModule = {
  keys: monthlyPaymentsKeys,
  moneyWriteInvalidations,

  accountOptions: () => useCases.listAccountOptions(accounts),

  month: (month: YearMonth, debtId?: string) => useCases.getMonth(months, month, debtId),
  projection: (from: YearMonth, length: ProjectionLength) => useCases.getProjection(months, from, length),
  upcoming: (days?: number) => useCases.getUpcoming(months, days),

  plans: (filters: PlanFilters) => useCases.listPlans(plans, filters),
  plan: (planId: string) => useCases.getPlan(plans, planId),
  planInstallments: (planId: string) => useCases.getPlanInstallments(plans, planId),
  previewPlan: (input: PlanInput, signal?: AbortSignal) => useCases.previewPlan(plans, input, signal),
  createPlan: (input: PlanInput, idempotencyKey: string) => useCases.createPlan(plans, input, idempotencyKey),
  updatePlan: (planId: string, input: PlanUpdateInput) => useCases.updatePlan(plans, planId, input),
  cancelPlan: (planId: string, version: number) => useCases.cancelPlan(plans, planId, version),
  settlePlan: (planId: string, version: number) => useCases.settlePlan(plans, planId, version),

  registerPayment: (itemId: string, input: PaymentInput, idempotencyKey: string) => useCases.registerPayment(payments, itemId, input, idempotencyKey),
  voidPayment: (itemId: string, paymentId: string) => useCases.voidPayment(payments, itemId, paymentId),

  createManualCharge: (input: ManualChargeInput, idempotencyKey: string) => useCases.createManualCharge(charges, input, idempotencyKey),
  updateManualCharge: (chargeId: string, input: ManualChargeUpdateInput) => useCases.updateManualCharge(charges, chargeId, input),
  voidManualCharge: (chargeId: string) => useCases.voidManualCharge(charges, chargeId),
};
