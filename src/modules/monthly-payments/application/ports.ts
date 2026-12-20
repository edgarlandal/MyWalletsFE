import type {
  CalendarMonth, DebtOption, DeferralPlanInput, InstallmentPaymentInput, InstallmentUpdateInput, ManualPlanInput,
  MonthPaymentInput, Plan, PlanFilters, PurchasePlanInput, SourceAccount,
} from './contracts';

export interface MonthlyPaymentsGateway {
  debtOptions(): Promise<DebtOption[]>;
  accounts(): Promise<SourceAccount[]>;
  calendar(from: string, to: string, debtId?: string): Promise<CalendarMonth[]>;
  plans(filters: PlanFilters): Promise<Plan[]>;
  plan(planId: string): Promise<Plan>;
  createManual(input: ManualPlanInput): Promise<Plan>;
  createPurchase(input: PurchasePlanInput): Promise<Plan>;
  createDeferral(input: DeferralPlanInput): Promise<Plan>;
  payInstallment(installmentId: string, input: InstallmentPaymentInput): Promise<Plan>;
  payMonth(debtId: string, month: string, input: MonthPaymentInput): Promise<Plan[]>;
  unpayInstallment(installmentId: string): Promise<void>;
  updateInstallment(installmentId: string, input: InstallmentUpdateInput): Promise<Plan>;
  cancelPlan(planId: string): Promise<void>;
}
