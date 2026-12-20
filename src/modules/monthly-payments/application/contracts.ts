/** Transport shapes of /api/v1/monthly-payments. Money and rates are decimal strings; months are YYYY-MM. */
export type InstallmentStatus = 'pending' | 'paid';
export type PlanKind = 'manual' | 'purchase' | 'deferral';
export type PlanStatus = 'active' | 'completed' | 'cancelled';
export type InterestMethod = 'french' | 'flat';
export type ChargeType = 'amount' | 'percent';

export type Installment = {
  id: string; number: number; month: string;
  amount: string; paid_amount: string; overpaid_amount: string;
  status: InstallmentStatus; paid_on: string | null; source_account_id: string | null;
};

export type Plan = {
  id: string; debt_id: string; kind: PlanKind; description: string;
  principal: string; charge: string; total_to_pay: string; term_months: number; monthly_share: string;
  purchase_date: string | null; annual_rate: string | null; method: InterestMethod | null;
  charge_type: ChargeType | null; charge_value: string | null;
  status: PlanStatus; installments: Installment[];
};

export type CalendarEntry = { plan_id: string; description: string; installment: Installment };
export type CalendarDebt = { debt_id: string; debt_name: string; total: string; paid: string; entries: CalendarEntry[] };
export type CalendarMonth = { month: string; total: string; paid: string; pending: string; debts: CalendarDebt[] };

export type ManualPlanInput = { debt_id: string; description: string; installments: { month: string; amount: string }[] };
export type PurchasePlanInput = {
  debt_id: string; description: string; total: string; term_months: number; purchase_date: string;
  annual_rate?: string; method?: InterestMethod; first_month?: string;
};
export type DeferralPlanInput = {
  debt_id: string; description: string; principal: string; term_months: number;
  charge_type: ChargeType; charge_value: string; first_month?: string;
};
export type InstallmentPaymentInput = { paid_on: string; amount?: string; source_account_id?: string };
export type MonthPaymentInput = { paid_on: string; source_account_id?: string };
export type InstallmentUpdateInput = { amount: string; month: string };
export type PlanFilters = { debt_id?: string; status?: PlanStatus };

/** A card (GET /cards) or any other debt (GET /debts); current_balance is the total debt. */
export type DebtOption = {
  id: string; name: string; kind: string; last_four_digits: string | null; currency: string;
  credit_limit: string | null; current_balance: string; monthly_payment: string; available_credit: string | null;
};

/** GET /accounts row, the source of a payment. */
export type SourceAccount = { id: string; name: string; currency: string; balance: string; is_archived: boolean };
