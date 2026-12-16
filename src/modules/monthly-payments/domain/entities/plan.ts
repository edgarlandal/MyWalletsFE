import type { Money } from '@/shared/domain/money';
import type { Rate } from '@/shared/domain/rate';
import type { AccountAdjustment, BlockingReason } from './account';
import type { ItemStatus } from './month';

export type PlanType = 'no_interest' | 'with_interest' | 'deferred';
export type RateUnit = 'annual' | 'monthly';
export type RateType = 'nominal' | 'effective';
export type InterestMethod = 'french' | 'flat';
export type DeferralInterestPolicy = 'none' | 'capitalize';
export type PlanStatus = 'active' | 'completed' | 'cancelled' | 'settled';

export type InterestTerms = { rate: Rate; unit: RateUnit; rate_type: RateType; method: InterestMethod; vat_rate: Rate | null };

/** Dates stay as YYYY-MM-DD strings (see CalendarDate); money as Money; rates as Rate. */
export type PlanInput = {
  debt_id: string;
  concept: string;
  purchase_date: string;
  purchase_amount: Money;
  down_payment: Money;
  plan_type: PlanType;
  installments: number;
  first_due_date: string;
  deferral_months: number;
  deferral_interest_policy: DeferralInterestPolicy | null;
  interest: InterestTerms | null;
  notes: string | null;
};

/** Only unpaid installments change; the API decides which. `version` guards against 409 conflicts. */
export type PlanUpdateInput = Partial<Omit<PlanInput, 'debt_id'>> & { version: number };

export type PlanAssumptions = {
  method: InterestMethod | null;
  /** Fraction (0.03 = 3 %), unlike request rates which are percentages. */
  monthly_rate: Rate | null;
  rounding: string;
  deferral_interest_policy: DeferralInterestPolicy | null;
  vat_applied: boolean;
  disclaimer: string;
};

export type ScheduleRow = {
  number: number;
  due_date: string;
  due_month: string;
  principal: Money;
  interest: Money;
  vat: Money;
  total_amount: Money;
  remaining_balance: Money;
};

export type PlanPreview = {
  debt_id: string;
  account_name: string;
  concept: string;
  plan_type: PlanType;
  financed_amount: Money;
  installments: number;
  monthly_payment: Money;
  total_interest: Money;
  total_vat: Money;
  total_to_pay: Money;
  assumptions: PlanAssumptions;
  installments_schedule: ScheduleRow[];
  account_adjustment: AccountAdjustment;
  can_apply: boolean;
  blocking_reasons: BlockingReason[];
};

export type Plan = PlanPreview & Omit<PlanInput, 'purchase_amount' | 'down_payment'> & {
  id: string;
  purchase_amount: Money;
  down_payment: Money;
  remaining_installments: number;
  status: PlanStatus;
  version: number;
};

export type PlanInstallment = ScheduleRow & { item_id: string; paid_amount: Money; status: ItemStatus };

export type PlanFilters = { status?: PlanStatus; debt_id?: string; plan_type?: PlanType; cursor?: string };
