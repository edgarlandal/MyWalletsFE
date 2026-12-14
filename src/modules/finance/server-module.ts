import { getAccounts, getDashboardSummary, getTransactions } from './application/use-cases';
import { FinanceReaderHttp } from './infrastructure/finance-reader-http';

const reader = new FinanceReaderHttp();

export const financeServerModule = {
  getAccounts: getAccounts(reader),
  getTransactions: (limit = 50) => getTransactions(reader, limit)(),
  getDashboardSummary: getDashboardSummary(reader),
};
