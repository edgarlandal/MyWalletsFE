import type { DebtKind } from '../application/contracts';

export type DebtFormField = 'lastFour' | 'creditLimit' | 'originalAmount' | 'statementDay' | 'dueDay' | 'nextDueDate' | 'ratePercent' | 'rateType' | 'monthlyPayment' | 'termMonths';
export type DebtKindConfig = { revolving: boolean; formFields: readonly DebtFormField[] };

export const DEBT_KIND_CONFIGURATION = {
  credit_card: { revolving: true, formFields: ['lastFour', 'creditLimit', 'statementDay', 'dueDay', 'ratePercent', 'rateType'] },
  // Loans have no statement cycle: the API takes their next payment date (statement_day/due_day go together, cards only).
  personal_loan: { revolving: false, formFields: ['originalAmount', 'monthlyPayment', 'termMonths', 'nextDueDate', 'ratePercent', 'rateType'] },
  auto_loan: { revolving: false, formFields: ['originalAmount', 'monthlyPayment', 'termMonths', 'nextDueDate', 'ratePercent', 'rateType'] },
  mortgage: { revolving: false, formFields: ['originalAmount', 'monthlyPayment', 'termMonths', 'nextDueDate', 'ratePercent', 'rateType'] },
  other: { revolving: false, formFields: ['originalAmount', 'nextDueDate', 'ratePercent', 'rateType'] },
} as const satisfies Record<DebtKind, DebtKindConfig>;
