import type { DebtKind } from '../application/contracts';

export type DebtFormField = 'lastFour' | 'creditLimit' | 'originalAmount' | 'statementDay' | 'dueDay' | 'ratePercent' | 'rateType' | 'monthlyPayment' | 'termMonths';
export type DebtKindConfig = { revolving: boolean; formFields: readonly DebtFormField[] };

export const DEBT_KIND_CONFIGURATION = {
  credit_card: { revolving: true, formFields: ['lastFour', 'creditLimit', 'statementDay', 'dueDay', 'ratePercent', 'rateType'] },
  personal_loan: { revolving: false, formFields: ['originalAmount', 'monthlyPayment', 'termMonths', 'dueDay', 'ratePercent', 'rateType'] },
  auto_loan: { revolving: false, formFields: ['originalAmount', 'monthlyPayment', 'termMonths', 'dueDay', 'ratePercent', 'rateType'] },
  mortgage: { revolving: false, formFields: ['originalAmount', 'monthlyPayment', 'termMonths', 'dueDay', 'ratePercent', 'rateType'] },
  other: { revolving: false, formFields: ['originalAmount', 'dueDay', 'ratePercent', 'rateType'] },
} as const satisfies Record<DebtKind, DebtKindConfig>;
