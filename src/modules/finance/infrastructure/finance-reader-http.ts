import type { Account, DashboardSummary, Transaction } from '../application/contracts';
import type { FinanceReader } from '../application/ports/finance-reader';
import { serverApi } from '@/shared/infrastructure/http/server-api';

export class FinanceReaderHttp implements FinanceReader {
  getAccounts() { return serverApi<Account[]>('accounts'); }
  getTransactions(limit: number) { return serverApi<Transaction[]>(`transactions?limit=${limit}`); }
  getDashboardSummary() { return serverApi<DashboardSummary>('dashboard/summary'); }
}
