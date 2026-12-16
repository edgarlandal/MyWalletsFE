/** API codes for account rules. The API enforces them; the UI only recognises and displays them. */
export const ACCOUNT_RULE_CODES = ['credit_limit_exceeded', 'monthly_payment_exceeds_debt', 'assigned_exceeds_debt'] as const;
export type AccountRuleCode = (typeof ACCOUNT_RULE_CODES)[number];

export function isAccountRuleCode(code: string | undefined): code is AccountRuleCode {
  return ACCOUNT_RULE_CODES.some((known) => known === code);
}

/** Raised before any request when an input breaks the contract shape (never a financial calculation). */
export class InvalidMonthlyPaymentInputError extends Error {
  constructor(readonly reason: 'interest_required' | 'deferral_policy_required' | 'amount_not_positive' | 'idempotency_key_required') {
    super(reason);
    this.name = 'InvalidMonthlyPaymentInputError';
  }
}
