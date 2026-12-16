import type { Money } from '@/shared/domain/money';
import { InvalidMonthlyPaymentInputError } from '../../domain/errors';

export function requirePositive(amount: Money): void {
  if (!amount.amount.gt(0)) throw new InvalidMonthlyPaymentInputError('amount_not_positive');
}

export function requireIdempotencyKey(key: string): void {
  if (!key.trim()) throw new InvalidMonthlyPaymentInputError('idempotency_key_required');
}
