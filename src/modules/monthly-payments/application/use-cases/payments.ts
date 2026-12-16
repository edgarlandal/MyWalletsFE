import type { ManualChargeInput, ManualChargeUpdateInput, PaymentInput } from '../../domain/entities/month';
import type { ManualChargeWriter, PaymentWriter } from '../ports';
import { requireIdempotencyKey, requirePositive } from './guards';

export const registerPayment = (writer: PaymentWriter, itemId: string, input: PaymentInput, idempotencyKey: string) => {
  requirePositive(input.amount);
  requireIdempotencyKey(idempotencyKey);
  return writer.register(itemId, input, idempotencyKey);
};

export const voidPayment = (writer: PaymentWriter, itemId: string, paymentId: string) => writer.void(itemId, paymentId);

export const createManualCharge = (writer: ManualChargeWriter, input: ManualChargeInput, idempotencyKey: string) => {
  requirePositive(input.amount);
  requireIdempotencyKey(idempotencyKey);
  return writer.create(input, idempotencyKey);
};

export const updateManualCharge = (writer: ManualChargeWriter, chargeId: string, input: ManualChargeUpdateInput) => {
  if (input.amount) requirePositive(input.amount);
  return writer.update(chargeId, input);
};

export const voidManualCharge = (writer: ManualChargeWriter, chargeId: string) => writer.void(chargeId);
