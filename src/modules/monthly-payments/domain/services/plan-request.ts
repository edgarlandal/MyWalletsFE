import type { PlanInput } from '../entities/plan';
import { InvalidMonthlyPaymentInputError } from '../errors';
import { PLAN_TYPE_CONFIG } from './plan-type-config';

/**
 * Shapes a plan request to the contract of its plan type: a no-interest plan never carries `interest`,
 * a non-deferred plan never carries deferral data. It checks shape only; the API owns every financial rule.
 */
export function normalizePlanInput(input: PlanInput): PlanInput {
  const config = PLAN_TYPE_CONFIG[input.plan_type];
  if (config.interest === 'required' && !input.interest) throw new InvalidMonthlyPaymentInputError('interest_required');
  const interest = config.interest === 'none' ? null : input.interest;
  if (!config.deferral) return { ...input, interest, deferral_months: 0, deferral_interest_policy: null };
  if (interest && !input.deferral_interest_policy) throw new InvalidMonthlyPaymentInputError('deferral_policy_required');
  return { ...input, interest, deferral_interest_policy: interest ? input.deferral_interest_policy : null };
}
