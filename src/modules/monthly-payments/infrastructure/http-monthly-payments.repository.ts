import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type { ManualChargeInput, ManualChargeUpdateInput, PaymentInput } from '../domain/entities/month';
import type { PlanFilters, PlanInput, PlanUpdateInput } from '../domain/entities/plan';
import type {
  CursorPageDto, ManualChargeDto, MonthViewDto, PaymentDto, PlanDto, PlanInstallmentDto, PlanPreviewDto, ProjectionDto, UpcomingDto,
} from '../application/dto/api-contract';
import type { ManualChargeWriter, MonthReader, PaymentWriter, PlanReader, PlanWriter } from '../application/ports';
import { jsonRequest, queryString, segment } from './http';
import * as map from './mappers';

export class HttpPlanRepository implements PlanReader, PlanWriter {
  async list(filters: PlanFilters) {
    const page = await apiRequest<CursorPageDto<PlanDto>>(`installment-plans${queryString(filters)}`);
    return { ...page, items: page.items.map(map.toPlan) };
  }

  async get(planId: string) { return map.toPlan(await apiRequest<PlanDto>(`installment-plans/${segment(planId)}`)); }

  async installments(planId: string) {
    const page = await apiRequest<CursorPageDto<PlanInstallmentDto>>(`installment-plans/${segment(planId)}/installments`);
    return page.items.map(map.toPlanInstallment);
  }

  async preview(input: PlanInput, signal?: AbortSignal) {
    const options = signal ? { signal } : {};
    return map.toPlanPreview(await apiRequest<PlanPreviewDto>('installment-plans/preview', jsonRequest('POST', map.toPlanRequestDto(input), options)));
  }

  async create(input: PlanInput, idempotencyKey: string) {
    return map.toPlan(await apiRequest<PlanDto>('installment-plans', jsonRequest('POST', map.toPlanRequestDto(input), { idempotencyKey })));
  }

  async update(planId: string, input: PlanUpdateInput) {
    return map.toPlan(await apiRequest<PlanDto>(`installment-plans/${segment(planId)}`, jsonRequest('PATCH', map.toPlanUpdateDto(input))));
  }

  async cancel(planId: string, version: number) {
    return map.toPlan(await apiRequest<PlanDto>(`installment-plans/${segment(planId)}/cancel`, jsonRequest('POST', { version })));
  }

  async settle(planId: string, version: number) {
    return map.toPlan(await apiRequest<PlanDto>(`installment-plans/${segment(planId)}/settle`, jsonRequest('POST', { version })));
  }
}

export class HttpMonthRepository implements MonthReader {
  async month(month: string, debtId?: string) {
    return map.toMonthView(await apiRequest<MonthViewDto>(`monthly-payments${queryString({ month, debt_id: debtId })}`));
  }

  async summary(from: string, to: string) {
    return map.toProjection(await apiRequest<ProjectionDto>(`monthly-payments/summary${queryString({ from, to })}`));
  }

  async upcoming(days: number) {
    const result = await apiRequest<UpcomingDto>(`monthly-payments/upcoming${queryString({ days })}`);
    return result.items.map(map.toMonthlyItem);
  }
}

export class HttpPaymentRepository implements PaymentWriter {
  async register(itemId: string, input: PaymentInput, idempotencyKey: string) {
    return map.toPayment(await apiRequest<PaymentDto>(
      `monthly-payments/items/${segment(itemId)}/payments`, jsonRequest('POST', map.toPaymentRequestDto(input), { idempotencyKey })));
  }

  async void(itemId: string, paymentId: string) {
    return map.toPayment(await apiRequest<PaymentDto>(
      `monthly-payments/items/${segment(itemId)}/payments/${segment(paymentId)}/void`, jsonRequest('POST', {})));
  }
}

export class HttpManualChargeRepository implements ManualChargeWriter {
  async create(input: ManualChargeInput, idempotencyKey: string) {
    return map.toMonthlyItem(await apiRequest<ManualChargeDto>('manual-charges', jsonRequest('POST', map.toManualChargeRequestDto(input), { idempotencyKey })));
  }

  async update(chargeId: string, input: ManualChargeUpdateInput) {
    return map.toMonthlyItem(await apiRequest<ManualChargeDto>(`manual-charges/${segment(chargeId)}`, jsonRequest('PATCH', map.toManualChargeUpdateDto(input))));
  }

  async void(chargeId: string) {
    return map.toMonthlyItem(await apiRequest<ManualChargeDto>(`manual-charges/${segment(chargeId)}/void`, jsonRequest('POST', {})));
  }
}
