import { Money } from '@/shared/domain/money';
import { Rate } from '@/shared/domain/rate';
import type { AccountAdjustment, AccountOption } from '../domain/entities/account';
import type { ManualChargeInput, ManualChargeUpdateInput, MonthView, MonthlyItem, Payment, PaymentInput, Projection } from '../domain/entities/month';
import type { InterestTerms, Plan, PlanInput, PlanInstallment, PlanPreview, PlanUpdateInput, ScheduleRow } from '../domain/entities/plan';
import type {
  AccountAdjustmentDto, AccountOptionDto, InterestDto, ManualChargeRequestDto, ManualChargeUpdateDto, MonthViewDto, MonthlyItemDto,
  PaymentDto, PaymentRequestDto, PlanDto, PlanInstallmentDto, PlanPreviewDto, PlanRequestDto, PlanUpdateDto, ProjectionDto, ScheduleRowDto,
} from '../application/dto/api-contract';

/** Request rates are percentages; the user may type up to 4 decimals, VAT up to 2. */
const RATE_DECIMALS = 4;
const VAT_DECIMALS = 2;

const money = Money.from;
const nullableMoney = (value: string | null | undefined) => (value == null ? null : Money.from(value));

// ---------- API → domain ----------

export const toAccountOption = (dto: AccountOptionDto): AccountOption => ({
  id: dto.id, name: dto.name, currency: dto.currency, version: dto.version,
  credit_total: nullableMoney(dto.credit_limit), total_debt: money(dto.current_balance), monthly_payment: money(dto.monthly_payment),
  available_credit: nullableMoney(dto.available_credit),
});

export const toAccountAdjustment = (dto: AccountAdjustmentDto): AccountAdjustment => ({
  debt_id: dto.debt_id, account_name: dto.account_name, credit_total: nullableMoney(dto.credit_total),
  total_debt_before: money(dto.total_debt_before), total_debt_after: money(dto.total_debt_after),
  monthly_payment_before: money(dto.monthly_payment_before), monthly_payment_after: money(dto.monthly_payment_after),
  available_credit_after: nullableMoney(dto.available_credit_after),
});

const toScheduleRow = (dto: ScheduleRowDto): ScheduleRow => ({
  number: dto.number, due_date: dto.due_date, due_month: dto.due_month,
  principal: money(dto.principal), interest: money(dto.interest), vat: money(dto.vat),
  total_amount: money(dto.total_amount), remaining_balance: money(dto.remaining_balance),
});

const toInterest = (dto: InterestDto | null): InterestTerms | null => dto && ({
  rate: Rate.fromPercentString(dto.rate), unit: dto.unit, rate_type: dto.rate_type, method: dto.method,
  vat_rate: dto.vat_rate == null ? null : Rate.fromPercentString(dto.vat_rate),
});

export const toPlanPreview = (dto: PlanPreviewDto): PlanPreview => ({
  debt_id: dto.debt_id, account_name: dto.account_name, concept: dto.concept, plan_type: dto.plan_type,
  financed_amount: money(dto.financed_amount), installments: dto.installments, monthly_payment: money(dto.monthly_payment),
  total_interest: money(dto.total_interest), total_vat: money(dto.total_vat), total_to_pay: money(dto.total_to_pay),
  assumptions: {
    ...dto.assumptions,
    // monthly_rate is a fraction in the contract, unlike request rates.
    monthly_rate: dto.assumptions.monthly_rate == null ? null : Rate.fromApiString(dto.assumptions.monthly_rate),
  },
  installments_schedule: dto.installments_schedule.map(toScheduleRow),
  account_adjustment: toAccountAdjustment(dto.account_adjustment),
  can_apply: dto.can_apply, blocking_reasons: dto.blocking_reasons,
});

export const toPlan = (dto: PlanDto): Plan => ({
  ...toPlanPreview(dto),
  id: dto.id, status: dto.status, version: dto.version, remaining_installments: dto.remaining_installments,
  purchase_date: dto.purchase_date, first_due_date: dto.first_due_date,
  purchase_amount: money(dto.purchase_amount), down_payment: money(dto.down_payment),
  deferral_months: dto.deferral_months, deferral_interest_policy: dto.deferral_interest_policy,
  interest: toInterest(dto.interest), notes: dto.notes,
});

export const toPlanInstallment = (dto: PlanInstallmentDto): PlanInstallment => ({
  ...toScheduleRow(dto), item_id: dto.item_id, paid_amount: money(dto.paid_amount), status: dto.status,
});

export const toMonthlyItem = (dto: MonthlyItemDto): MonthlyItem => ({
  ...dto,
  principal: money(dto.principal), interest: money(dto.interest), vat: money(dto.vat),
  total_amount: money(dto.total_amount), paid_amount: money(dto.paid_amount), overpaid_amount: money(dto.overpaid_amount),
  payments: (dto.payments ?? []).map((payment) => ({ ...payment, amount: money(payment.amount) })),
});

export const toMonthView = (dto: MonthViewDto): MonthView => ({
  month: dto.month, currency: dto.currency,
  totals: {
    total: money(dto.totals.total), paid: money(dto.totals.paid), pending: money(dto.totals.pending),
    overdue: money(dto.totals.overdue), interest_total: money(dto.totals.interest_total),
  },
  by_account: dto.by_account.map((group) => ({
    debt_id: group.debt_id, account_name: group.account_name,
    total: money(group.total), paid: money(group.paid), pending: money(group.pending),
    total_debt: money(group.total_debt), assigned_pending: money(group.assigned_pending), unassigned: money(group.unassigned),
    items: group.items.map(toMonthlyItem),
  })),
});

export const toProjection = (dto: ProjectionDto): Projection => ({
  from: dto.from, to: dto.to,
  months: dto.months.map((month) => ({
    month: month.month, total: money(month.total), paid: money(month.paid),
    pending: money(month.pending), interest_total: money(month.interest_total),
  })),
});

export const toPayment = (dto: PaymentDto): Payment => ({
  id: dto.id, item_id: dto.item_id, amount: money(dto.amount), paid_on: dto.paid_on, status: dto.status,
  overpaid_amount: money(dto.overpaid_amount), created_at: dto.created_at,
  account_adjustment: toAccountAdjustment(dto.account_adjustment),
});

// ---------- domain → API ----------

const toInterestDto = (interest: InterestTerms | null): InterestDto | null => interest && ({
  rate: interest.rate.toPercentString(RATE_DECIMALS), unit: interest.unit, rate_type: interest.rate_type, method: interest.method,
  vat_rate: interest.vat_rate ? interest.vat_rate.toPercentString(VAT_DECIMALS) : null,
});

export const toPlanRequestDto = (input: PlanInput): PlanRequestDto => ({
  ...input,
  purchase_amount: input.purchase_amount.toString(),
  down_payment: input.down_payment.toString(),
  interest: toInterestDto(input.interest),
});

export function toPlanUpdateDto(input: PlanUpdateInput): PlanUpdateDto {
  const { purchase_amount, down_payment, interest, ...rest } = input;
  return {
    ...rest,
    ...(purchase_amount ? { purchase_amount: purchase_amount.toString() } : {}),
    ...(down_payment ? { down_payment: down_payment.toString() } : {}),
    ...(interest !== undefined ? { interest: toInterestDto(interest) } : {}),
  };
}

export const toPaymentRequestDto = (input: PaymentInput): PaymentRequestDto => ({ ...input, amount: input.amount.toString() });

export const toManualChargeRequestDto = (input: ManualChargeInput): ManualChargeRequestDto => ({ ...input, amount: input.amount.toString() });

export function toManualChargeUpdateDto(input: ManualChargeUpdateInput): ManualChargeUpdateDto {
  const { amount, ...rest } = input;
  return { ...rest, ...(amount ? { amount: amount.toString() } : {}) };
}
