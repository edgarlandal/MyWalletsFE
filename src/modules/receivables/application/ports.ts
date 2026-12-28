import type { Receivable, ReceivableInput, ReceivableList, ReceivablePaymentInput } from './contracts';

export interface ReceivablesGateway {
  list(): Promise<ReceivableList>;
  /** GET /debts/summary total_balance: the user's total debt, read only to show "Debo − Me deben". */
  totalDebt(): Promise<string>;
  create(input: ReceivableInput, idempotencyKey: string): Promise<Receivable>;
  pay(receivableId: string, input: ReceivablePaymentInput, idempotencyKey: string): Promise<Receivable>;
  remove(receivableId: string): Promise<void>;
}
