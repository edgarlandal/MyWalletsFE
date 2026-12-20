import { PlanDetailPage } from '@/modules/monthly-payments';

export default async function PlanDetailRoute({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  return <PlanDetailPage planId={planId} />;
}
