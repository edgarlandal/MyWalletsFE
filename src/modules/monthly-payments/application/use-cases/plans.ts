import type { PlanFilters, PlanInput, PlanUpdateInput } from '../../domain/entities/plan';
import { normalizePlanInput } from '../../domain/services/plan-request';
import type { PlanReader, PlanWriter } from '../ports';
import { requireIdempotencyKey, requirePositive } from './guards';

export const previewPlan = (writer: PlanWriter, input: PlanInput, signal?: AbortSignal) => {
  requirePositive(input.purchase_amount);
  return writer.preview(normalizePlanInput(input), signal);
};

export const createPlan = (writer: PlanWriter, input: PlanInput, idempotencyKey: string) => {
  requirePositive(input.purchase_amount);
  requireIdempotencyKey(idempotencyKey);
  return writer.create(normalizePlanInput(input), idempotencyKey);
};

export const updatePlan = (writer: PlanWriter, planId: string, input: PlanUpdateInput) => writer.update(planId, input);
export const cancelPlan = (writer: PlanWriter, planId: string, version: number) => writer.cancel(planId, version);
export const settlePlan = (writer: PlanWriter, planId: string, version: number) => writer.settle(planId, version);

export const listPlans = (reader: PlanReader, filters: PlanFilters) => reader.list(filters);
export const getPlan = (reader: PlanReader, planId: string) => reader.get(planId);
export const getPlanInstallments = (reader: PlanReader, planId: string) => reader.installments(planId);
