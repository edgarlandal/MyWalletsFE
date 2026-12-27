import type { Receivable, ReceivableInput, ReceivableList, ReceivablePaymentInput } from './contracts';

export interface ReceivablesGateway {
  list(): Promise<ReceivableList>;
  /** GET /debts/summary total_balance: the user's total debt, read only to show "Debo − Me deben". */
  totalDebt(): Promise<string>;
  create(input: ReceivableInput): Promise<Receivable>;
  pay(receivableId: string, input: ReceivablePaymentInput): Promise<Receivable>;
  remove(receivableId: string): Promise<void>;
}
