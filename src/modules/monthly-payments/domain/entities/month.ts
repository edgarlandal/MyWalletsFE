import type { Money } from '@/shared/domain/money';
import type { AccountAdjustment } from './account';
import type { PlanType } from './plan';

export type ItemStatus = 'pending' | 'partially_paid' | 'paid' | 'overpaid' | 'overdue' | 'voided' | 'settled';
export type SourceType = 'installment' | 'manual';

export type ItemPayment = { id: string; amount: Money; paid_on: string; status: 'active' | 'voided' };

export type MonthlyItem = {
  id: string;
  source_type: SourceType;
  plan_id: string | null;
  installment_number: number | null;
  installments_total: number | null;
  debt_id: string;
  account_name: string;
  concept: string;
  /** null for manual charges. */
  plan_type: PlanType | null;
  due_month: string;
  due_date: string;
  principal: Money;
  interest: Money;
  vat: Money;
  total_amount: Money;
  paid_amount: Money;
  overpaid_amount: Money;
  paid_on: string | null;
  status: ItemStatus;
  version: number;
  payments: ItemPayment[];
};

export type MonthTotals = { total: Money; paid: Money; pending: Money; overdue: Money; interest_total: Money };

export type AccountGroup = {
  debt_id: string;
  account_name: string;
  total: Money;
  paid: Money;
  pending: Money;
  /** Whole-account figures, not just this month. */
  total_debt: Money;
  assigned_pending: Money;
  unassigned: Money;
  items: MonthlyItem[];
};

export type MonthView = { month: string; currency: string; totals: MonthTotals; by_account: AccountGroup[] };

export type ProjectionMonth = { month: string; total: Money; paid: Money; pending: Money; interest_total: Money };
export type Projection = { from: string; to: string; months: ProjectionMonth[] };
export type ProjectionLength = 3 | 6 | 12;

export type PaymentInput = { amount: Money; paid_on: string; note: string | null };
export type Payment = {
  id: string;
  item_id: string;
  amount: Money;
  paid_on: string;
  status: 'active' | 'voided';
  overpaid_amount: Money;
  created_at: string;
  account_adjustment: AccountAdjustment;
};

export type ManualChargeInput = { debt_id: string; concept: string; amount: Money; due_date: string; notes: string | null };
export type ManualChargeUpdateInput = Partial<Omit<ManualChargeInput, 'debt_id'>> & { version: number };
