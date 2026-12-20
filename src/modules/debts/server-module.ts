import type { DebtsSummary } from './application/contracts';
import { serverApi } from '@/shared/infrastructure/http/server-api';

/** Debt reads for server components (the browser module goes through the BFF proxy instead). */
export const debtsServerModule = {
  getSummary: () => serverApi<DebtsSummary>('debts/summary'),
};
