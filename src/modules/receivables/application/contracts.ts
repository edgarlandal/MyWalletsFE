import type { components } from '@/shared/infrastructure/api-types/schema';

type Schemas = components['schemas'];

/** Money is a 2-decimal string end to end; the API rejects extra fields, so inputs carry only what it accepts. */
export type Receivable = Schemas['ReceivableResponse'];
export type ReceivableList = Schemas['ReceivableListResponse'];
export type ReceivableInput = { debtor: string; reason?: string; amount: string };
export type ReceivablePaymentInput = { amount: string };
