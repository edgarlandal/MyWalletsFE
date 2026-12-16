import type { Debt, DebtNotification, DebtPayment, InstallmentPlan } from '@/modules/debts/application/contracts';

export const mockDebts: Debt[] = [
  {
    id: 'd1000000-0000-4000-8000-000000000001', name: 'Tarjeta de prueba', kind: 'credit_card', revolving: true,
    issuer: { id: 'i1000000-0000-4000-8000-000000000001', name: 'Emisor de ejemplo' }, last_four_digits: '2468', currency: 'MXN',
    credit_limit: '12000.00', original_amount: null, current_balance: '3200.00', available_credit: '8800.00', credit_utilization: '0.2667', credit_balance: '0.00',
    statement_day: 10, due_day: 25, next_statement_date: '2026-12-20', next_due_date: '2026-12-30', days_until_statement: 7, days_until_due: 17,
    current_cycle: { id: 'c1000000-0000-4000-8000-000000000001', statement_date: '2026-12-10', due_date: '2026-12-30', statement_balance: '3000.00', minimum_payment: '300.00', no_interest_payment: '3000.00', total_paid: '500.00', remaining_no_interest: '2500.00', overpaid_amount: '0.00', status: 'partially_paid' },
    monthly_payment: '1000.00', notes: null, status: 'active', balance_origin: 'manual', last_manually_updated_at: '2026-12-08T18:30:00Z', version: 1,
  },
  {
    id: 'd1000000-0000-4000-8000-000000000002', name: 'Préstamo de ejemplo', kind: 'personal_loan', revolving: false,
    issuer: { id: null, name: 'Acreedor de prueba' }, last_four_digits: null, currency: 'MXN', credit_limit: null,
    original_amount: '18000.00', current_balance: '9000.00', available_credit: null, credit_utilization: null, credit_balance: '0.00',
    statement_day: null, due_day: 15, next_statement_date: null, next_due_date: '2026-12-15', days_until_statement: null, days_until_due: 2,
    current_cycle: null, monthly_payment: '1500.00', notes: null, status: 'active', balance_origin: 'calculated', last_manually_updated_at: null, version: 1,
  },
];

export const mockPayments: DebtPayment[] = [
  { id: 'p1000000-0000-4000-8000-000000000001', debt_id: mockDebts[0]!.id, cycle_id: mockDebts[0]!.current_cycle!.id, amount: '500.00', paid_on: '2026-12-12', source_account_id: null, kind: 'regular', status: 'active', overpayment_amount: '0.00', note: 'Pago de demostración', created_at: '2026-12-12T18:00:00Z' },
];

export const mockNotifications: DebtNotification[] = [
  { id: 'n1000000-0000-4000-8000-000000000001', type: 'payment_due_upcoming', debt_id: mockDebts[0]!.id, cycle_id: mockDebts[0]!.current_cycle!.id, title: 'Pago de prueba próximo', message: 'Este aviso es ficticio y sirve para probar el centro de notificaciones.', due_date: '2026-12-30', status: 'pending', snoozed_until: null, created_at: '2026-12-13T18:00:00Z' },
  { id: 'n1000000-0000-4000-8000-000000000002', type: 'statement_cut_upcoming', debt_id: mockDebts[0]!.id, cycle_id: null, title: 'Corte de prueba próximo', message: 'Captura el estado de cuenta cuando lo recibas.', due_date: '2026-12-20', status: 'sent', snoozed_until: null, created_at: '2026-12-12T12:00:00Z' },
];

export const mockPlans: Array<InstallmentPlan & { debt_id: string }> = [];
/** Stored in the API shape (offsets per reminder kind), as the backend returns it. */
export const mockReminderSettings = { statement_offsets: [7, 3, 1], due_offsets: [7, 3, 1], high_utilization_threshold: '0.8000', enabled: true };
