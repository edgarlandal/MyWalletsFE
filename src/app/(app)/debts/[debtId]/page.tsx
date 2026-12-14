import { DebtDetailPage } from '@/modules/debts';

export default async function DebtDetailRoute({ params }: { params: Promise<{ debtId: string }> }) {
  const { debtId } = await params;
  return <DebtDetailPage debtId={debtId} />;
}
