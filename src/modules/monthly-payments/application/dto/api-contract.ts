/**
 * Transport types for /api/v1, transcribed from the Monthly Payments contract (section 9).
 * Single replaceable file: when the OpenAPI exists, re-export these from
 * '@/shared/infrastructure/api-types/schema' and delete the hand-written shapes.
 * Money is a decimal string; request rates and VAT are percentages ("36.00" = 36 %).
 *
 * Fields marked ASSUMPTION are not in the written contract and were agreed as design assumptions.
 */
import type { DeferralInterestPolicy, InterestMethod, PlanStatus, PlanType, RateType, RateUnit } from '../../domain/entities/plan';
import type { ItemStatus, SourceType } from '../../domain/entities/month';
import type { AccountRuleCode } from '../../domain/errors';

export type DecimalString = string;
export type CursorPageDto<T> = { items: T[]; next_cursor: string | null; total: number };

/** The account fields of a Debts response (GET /cards and GET /debts); credit_limit is null for loans. */
export type AccountOptionDto = {
  id: string; name: string; currency: string;
  credit_limit: DecimalString | null; current_balance: DecimalString; monthly_payment: DecimalString;
  available_credit: DecimalString | null;
  version: number;
};

export type InterestDto = { rate: DecimalString; unit: RateUnit; rate_type: RateType; method: InterestMethod; vat_rate: DecimalString | null };

export type PlanRequestDto = {
  debt_id: string; concept: string; purchase_date: string;
  purchase_amount: DecimalString; down_payment: DecimalString;
  plan_type: PlanType; installments: number; first_due_date: string;
  deferral_months: number; deferral_interest_policy: DeferralInterestPolicy | null;
  interest: InterestDto | null; notes: string | null;
};

export type PlanUpdateDto = Partial<Omit<PlanRequestDto, 'debt_id'>> & { version: number };

export type AssumptionsDto = {
  method: InterestMethod | null;
  /** Fraction, not percentage (contract example "0.030000" = 3 % monthly). */
  monthly_rate: DecimalString | null;
  rounding: string; deferral_interest_policy: DeferralInterestPolicy | null;
  vat_applied: boolean; disclaimer: string;
};

export type ScheduleRowDto = {
  number: number; due_date: string; due_month: string;
  principal: DecimalString; interest: DecimalString; vat: DecimalString;
  total_amount: DecimalString; remaining_balance: DecimalString;
};

export type AccountAdjustmentDto = {
  debt_id: string; account_name: string; credit_total: DecimalString | null;
  total_debt_before: DecimalString; total_debt_after: DecimalString;
  monthly_payment_before: DecimalString; monthly_payment_after: DecimalString;
  available_credit_after: DecimalString | null;
};

export type BlockingReasonDto = { code: AccountRuleCode; message: string };

export type PlanPreviewDto = {
  debt_id: string; account_name: string; concept: string; plan_type: PlanType;
  financed_amount: DecimalString; installments: number; monthly_payment: DecimalString;
  total_interest: DecimalString; total_vat: DecimalString; total_to_pay: DecimalString;
  assumptions: AssumptionsDto; installments_schedule: ScheduleRowDto[];
  account_adjustment: AccountAdjustmentDto; can_apply: boolean; blocking_reasons: BlockingReasonDto[];
};

/** ASSUMPTION: a saved plan echoes its request fields and reports remaining_installments. */
export type PlanDto = PlanPreviewDto & Omit<PlanRequestDto, 'concept' | 'debt_id' | 'plan_type' | 'installments'> & {
  id: string; remaining_installments: number; status: PlanStatus; version: number;
};

/** ASSUMPTION: GET /installment-plans/{id}/installments returns schedule rows with their item state. */
export type PlanInstallmentDto = ScheduleRowDto & { item_id: string; paid_amount: DecimalString; status: ItemStatus };

/** ASSUMPTION: items list their payments so a single payment can be voided from the row. */
export type ItemPaymentDto = { id: string; amount: DecimalString; paid_on: string; status: 'active' | 'voided' };

export type MonthlyItemDto = {
  id: string; source_type: SourceType; plan_id: string | null;
  installment_number: number | null; installments_total: number | null;
  debt_id: string; account_name: string; concept: string; plan_type: PlanType | null;
  due_month: string; due_date: string;
  principal: DecimalString; interest: DecimalString; vat: DecimalString; total_amount: DecimalString;
  paid_amount: DecimalString; overpaid_amount: DecimalString; paid_on: string | null;
  status: ItemStatus; version: number;
  payments?: ItemPaymentDto[];
};

export type MonthTotalsDto = { total: DecimalString; paid: DecimalString; pending: DecimalString; overdue: DecimalString; interest_total: DecimalString };

export type AccountGroupDto = {
  debt_id: string; account_name: string;
  total: DecimalString; paid: DecimalString; pending: DecimalString;
  total_debt: DecimalString; assigned_pending: DecimalString; unassigned: DecimalString;
  items: MonthlyItemDto[];
};

export type MonthViewDto = { month: string; currency: string; totals: MonthTotalsDto; by_account: AccountGroupDto[] };

export type ProjectionMonthDto = { month: string; total: DecimalString; paid: DecimalString; pending: DecimalString; interest_total: DecimalString };
export type ProjectionDto = { from: string; to: string; months: ProjectionMonthDto[] };

/** ASSUMPTION: GET /monthly-payments/upcoming returns { items }. */
export type UpcomingDto = { items: MonthlyItemDto[] };

export type PaymentRequestDto = { amount: DecimalString; paid_on: string; note: string | null };
export type PaymentDto = {
  id: string; item_id: string; amount: DecimalString; paid_on: string; status: 'active' | 'voided';
  overpaid_amount: DecimalString; created_at: string; account_adjustment: AccountAdjustmentDto;
};

export type ManualChargeRequestDto = { debt_id: string; concept: string; amount: DecimalString; due_date: string; notes: string | null };
export type ManualChargeUpdateDto = Partial<Omit<ManualChargeRequestDto, 'debt_id'>> & { version: number };

/** ASSUMPTION: manual-charge writes return the resulting monthly item. */
export type ManualChargeDto = MonthlyItemDto;

/** ASSUMPTION: cancel/settle take the plan version to detect 409 conflicts. */
export type PlanVersionDto = { version: number };

export type ApiErrorDto = { code: string; message: string; fields?: Array<{ field: string; message: string }>; request_id?: string };
