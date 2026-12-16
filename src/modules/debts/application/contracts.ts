/**
 * Contracts of the liabilities API (MyWalletsBE `app/modules/liabilities/presentation`). Cards live under /cards and
 * loans under /debts; DebtHttpRepository routes by kind. Replace with generated OpenAPI types once the backend is redeployed.
 */
export type DebtKind = 'credit_card' | 'personal_loan' | 'auto_loan' | 'mortgage' | 'other';
export type DebtStatus = 'active' | 'archived';
export type CycleStatus = 'upcoming' | 'open_to_pay' | 'partially_paid' | 'minimum_paid' | 'paid' | 'overpaid' | 'overdue';
export type PaymentKind = 'regular' | 'extra' | 'installment';
export type PaymentStatus = 'active' | 'voided';
export type NotificationType = 'statement_cut_upcoming' | 'payment_due_upcoming' | 'payment_due_today' | 'payment_overdue' | 'payment_received' | 'overpayment_detected' | 'high_utilization';
export type NotificationStatus = 'pending' | 'sent' | 'read' | 'dismissed';

export type DebtCycle = {
  id: string;
  statement_date: string | null;
  due_date: string | null;
  statement_balance: string | null;
  minimum_payment: string | null;
  no_interest_payment: string | null;
  total_paid: string | null;
  remaining_no_interest: string | null;
  overpaid_amount: string | null;
  status: CycleStatus;
};

export type Debt = {
  id: string;
  name: string;
  kind: DebtKind;
  revolving: boolean;
  issuer: { id: string | null; name: string } | null;
  last_four_digits: string | null;
  currency: string;
  credit_limit: string | null;
  original_amount: string | null;
  current_balance: string;
  available_credit: string | null;
  credit_utilization: string | null;
  credit_balance: string;
  statement_day: number | null;
  due_day: number | null;
  next_statement_date: string | null;
  next_due_date: string | null;
  days_until_statement: number | null;
  days_until_due: number | null;
  current_cycle: DebtCycle | null;
  status: DebtStatus;
  balance_origin: 'manual' | 'calculated' | 'reconciled';
  last_manually_updated_at: string | null;
  monthly_payment: string;
  notes: string | null;
  version: number;
};

export type DebtPage = { items: Debt[]; next_cursor: string | null; total: number };

export type DebtPayment = {
  id: string;
  debt_id: string;
  cycle_id: string | null;
  amount: string;
  paid_on: string;
  source_account_id: string | null;
  kind: PaymentKind;
  status: PaymentStatus;
  overpayment_amount: string;
  note: string | null;
  created_at: string;
};

export type DebtNotification = {
  id: string;
  type: NotificationType;
  debt_id: string;
  cycle_id: string | null;
  title: string;
  message: string;
  due_date: string | null;
  status: NotificationStatus;
  snoozed_until: string | null;
  created_at: string;
};

export type CursorPage<T> = { items: T[]; next_cursor: string | null; total: number };
export type DebtFilters = { kind?: DebtKind; status?: DebtStatus; cursor?: string; sort?: string; direction?: 'asc' | 'desc'; search?: string };
export type NotificationFilters = { type?: NotificationType; status?: NotificationStatus; cursor?: string };

/** Body of POST /cards | /debts (DebtCreate, extra fields forbidden). Rates are fractions (0.36 = 36 %). */
export type DebtWriteInput = {
  name: string;
  kind: DebtKind;
  revolving: boolean;
  issuer_name: string;
  last_four_digits?: string | null;
  currency: 'MXN';
  credit_limit?: string | null;
  original_amount?: string | null;
  current_balance: string;
  statement_day?: number | null;
  due_day?: number | null;
  /** Value, unit, type and valid-from travel together or not at all. */
  ordinary_rate?: string | null;
  ordinary_rate_unit?: 'annual' | 'monthly' | null;
  ordinary_rate_type?: 'nominal' | 'effective' | null;
  ordinary_rate_valid_from?: string | null;
  monthly_payment?: string;
  term_months?: number | null;
  /** Loans: first upcoming payment date (YYYY-MM-DD). Not editable after creation. */
  next_due_date?: string | null;
  notes?: string | null;
};

/** PATCH accepts a subset; the repository drops what DebtUpdate forbids. `expected_version` guards against 409. */
export type DebtUpdateInput = Partial<DebtWriteInput> & { expected_version?: number };

/** The backend derives statement and due dates from the card's statement_day/due_day. */
export type StatementInput = {
  statement_balance: string;
  minimum_payment: string;
  no_interest_payment: string;
};

export type PaymentInput = { amount: string; paid_on: string; source_account_id?: string | null; kind: PaymentKind; note?: string | null };
export type ItemList<T> = { items: T[] };
/** Card MSI plans (only /cards has them). */
export type InstallmentPlan = { id: string; name: string; original_amount: string; installment_amount: string; term_months: number; payments_made: number; remaining_balance: string };
export type InstallmentPlanInput = { name: string; original_amount: string; installment_amount: string; term_months: number };
/** UI shape; the repository maps it to the API's statement_offsets / due_offsets / enabled. */
export type ReminderSettings = { statement_reminder_enabled: boolean; payment_reminder_enabled: boolean; days_before: number[]; high_utilization_threshold: string | null };
export type PaymentCalendar = { statement_date: string | null; due_date: string | null; days_until_statement: number | null; days_until_due: number | null };
/** Loans only (/debts/{id}/amortization). */
export type Amortization = { items: Array<{ number: number; due_date: string; payment: string; principal: string; interest: string; remaining_balance: string }>; missing: string[]; assumptions: string[] };
export type ApiErrorBody = { code: string; message: string; fields?: Array<{ field: string; message: string }>; request_id?: string };
