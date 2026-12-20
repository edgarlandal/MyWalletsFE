import { NewPlanPage } from '@/modules/monthly-payments';

export default async function NewPlanRoute({ searchParams }: { searchParams: Promise<{ debt?: string | string[] }> }) {
  const { debt } = await searchParams;
  return <NewPlanPage initialDebtId={typeof debt === 'string' ? debt : ''} />;
}
