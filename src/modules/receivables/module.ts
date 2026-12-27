import { HttpReceivablesGateway } from './infrastructure/http-receivables.gateway';

/** Composition root: the only place that knows the HTTP adapter. Presentation imports this, never infrastructure. */
export const receivablesModule = Object.assign(new HttpReceivablesGateway(), {
  keys: {
    all: ['receivables'] as const,
    // Under the ['debts'] root so any debt write refreshes the "Debo" figure here too.
    totalDebt: ['debts', 'summary', 'total-balance'] as const,
  },
});
