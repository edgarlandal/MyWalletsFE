import type { Account, DashboardSummary, Transaction } from '../contracts';

export interface FinanceReader {
  getAccounts(): Promise<Account[]>;
  getTransactions(limit: number): Promise<Transaction[]>;
  getDashboardSummary(): Promise<DashboardSummary>;
}
