import { DebtDetailPage } from '@/modules/debts';
import { financeServerModule } from '@/modules/finance/server-module';

export default async function DebtDetailRoute({ params }: { params: Promise<{ debtId: string }> }) {
  const { debtId } = await params;
  // The source account is optional: if accounts fail to load, the payment form still works with "Sin cuenta de origen".
  const accounts = await financeServerModule.getAccounts().catch(() => []);
  const sourceAccounts = accounts.filter((account) => !account.is_archived).map((account) => ({ id: account.id, name: account.name }));
  return <DebtDetailPage debtId={debtId} sourceAccounts={sourceAccounts} />;
}
