/**
 * In-memory backend simulation for the Monthly Payments contract. This file plays the API's role, so it
 * computes schedules and account effects; production code never does. Fixtures are fictitious.
 */
import Decimal from 'decimal.js';
import { addDays, addMonths, format, parseISO } from 'date-fns';
import type { Debt } from '@/modules/debts/application/contracts';
import type {
  AccountAdjustmentDto, BlockingReasonDto, ItemPaymentDto, MonthTotalsDto, MonthlyItemDto, PaymentDto, PlanDto,
  PlanPreviewDto, PlanRequestDto, ScheduleRowDto,
} from '@/modules/monthly-payments/application/dto/api-contract';
import { mockDebts } from './debt-fixtures';

type FieldError = { field: string; message: string };
export type MockFailure = { status: number; code: string; message: string; fields?: FieldError[] };

const ROUND = Decimal.ROUND_HALF_UP;
const d = (value: Decimal.Value) => new Decimal(value);
const s = (value: Decimal) => value.toDecimalPlaces(2, ROUND).toFixed(2);
const max0 = (value: Decimal) => Decimal.max(value, 0);
const fmtMoney = (value: Decimal) => `MXN ${s(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const isMoney = (value: unknown): value is string => typeof value === 'string' && /^\d+(\.\d{1,2})?$/.test(value);
const DISCLAIMER = 'Estimación calculada con los datos capturados; puede diferir del cobro real del banco.';
const VERSION_CONFLICT = 'El registro cambió mientras lo veías. Recarga para ver la versión actual.';
/** Seeded balances, restored on reset (applied plans and charges move the debt's own balance, as the API does). */
const SEED_BALANCES = new Map(mockDebts.map((debt) => [debt.id, { current_balance: debt.current_balance, monthly_payment: debt.monthly_payment, version: debt.version }]));

export const fail = (status: number, code: string, message: string, fields?: FieldError[]): MockFailure =>
  (fields ? { status, code, message, fields } : { status, code, message });
export const isFailure = (value: unknown): value is MockFailure =>
  typeof value === 'object' && value !== null && 'status' in value && 'code' in value && !('id' in value);

const state = {
  plans: new Map<string, PlanDto>(),
  items: [] as MonthlyItemDto[],
  payments: new Map<string, PaymentDto>(),
  idempotent: new Map<string, unknown>(),
  today: () => format(new Date(), 'yyyy-MM-dd'),
};

// ---------- accounts ----------

const findDebt = (debtId: string) => mockDebts.find((debt) => debt.id === debtId && debt.status === 'active');
const accountNotFound = () => fail(404, 'account_not_found', 'La cuenta no existe o está archivada.');

const availableAfter = (debt: Debt, totalDebt: Decimal) => (debt.credit_limit == null ? null : s(d(debt.credit_limit).minus(totalDebt)));

function adjustment(debt: Debt, debtDelta: Decimal, monthlyDelta: Decimal): AccountAdjustmentDto {
  const totalAfter = d(debt.current_balance).plus(debtDelta);
  return {
    debt_id: debt.id, account_name: debt.name, credit_total: debt.credit_limit,
    total_debt_before: debt.current_balance, total_debt_after: s(totalAfter),
    monthly_payment_before: debt.monthly_payment, monthly_payment_after: s(max0(d(debt.monthly_payment).plus(monthlyDelta))),
    available_credit_after: availableAfter(debt, totalAfter),
  };
}

function apply(adj: AccountAdjustmentDto) {
  const debt = mockDebts.find((item) => item.id === adj.debt_id);
  if (!debt) return;
  Object.assign(debt, { current_balance: adj.total_debt_after, monthly_payment: adj.monthly_payment_after, available_credit: adj.available_credit_after });
  debt.version += 1;
}

const outstanding = (item: MonthlyItemDto) => max0(d(item.total_amount).minus(item.paid_amount));
const isOpen = (item: MonthlyItemDto) => item.status !== 'voided' && item.status !== 'settled';

function assignedPending(debtId: string) {
  return state.items.filter((item) => item.debt_id === debtId && isOpen(item)).reduce((sum, item) => sum.plus(outstanding(item)), d(0));
}

const unassigned = (debt: Debt) => max0(d(debt.current_balance).minus(assignedPending(debt.id)));

// ---------- plans ----------

function validatePlan(req: PlanRequestDto): MockFailure | null {
  const fields: FieldError[] = [];
  const amount = isMoney(req.purchase_amount) ? d(req.purchase_amount) : d(0);
  const down = isMoney(req.down_payment) ? d(req.down_payment) : d(-1);
  if (!req.concept?.trim() || req.concept.length > 120) fields.push({ field: 'concept', message: 'El concepto debe tener entre 1 y 120 caracteres.' });
  if (amount.lte(0)) fields.push({ field: 'purchase_amount', message: 'El monto debe ser mayor a cero.' });
  if (down.lt(0) || down.gte(amount)) fields.push({ field: 'down_payment', message: 'El enganche debe ser menor al monto.' });
  if (!Number.isInteger(req.installments) || req.installments < 1 || req.installments > 120) fields.push({ field: 'installments', message: 'Las mensualidades deben estar entre 1 y 120.' });
  if (req.first_due_date < req.purchase_date) fields.push({ field: 'first_due_date', message: 'El primer pago no puede ser anterior a la compra.' });
  if (req.plan_type === 'no_interest' && req.interest) fields.push({ field: 'interest', message: 'Un plan sin intereses no lleva tasa.' });
  if (req.plan_type === 'with_interest' && (!req.interest || d(req.interest.rate).lte(0))) fields.push({ field: 'interest.rate', message: 'La tasa debe ser mayor a cero.' });
  if (req.plan_type === 'deferred') {
    if (req.deferral_months < 1 || req.deferral_months >= req.installments) fields.push({ field: 'deferral_months', message: 'Los meses de diferimiento deben ser al menos 1 y menores a las mensualidades.' });
    if (req.interest && !req.deferral_interest_policy) fields.push({ field: 'deferral_interest_policy', message: 'Indica qué pasa con el interés durante el diferimiento.' });
  }
  return fields.length ? fail(422, 'validation_error', 'Revisa los datos capturados.', fields) : null;
}

function monthlyRate(req: PlanRequestDto): Decimal {
  if (!req.interest) return d(0);
  const rate = d(req.interest.rate).div(100);
  if (req.interest.unit === 'monthly') return rate;
  return req.interest.rate_type === 'nominal' ? rate.div(12) : rate.plus(1).pow(d(1).div(12)).minus(1);
}

function schedule(req: PlanRequestDto, rate: Decimal): ScheduleRowDto[] {
  const vatRate = req.interest?.vat_rate ? d(req.interest.vat_rate).div(100) : d(0);
  const deferral = req.plan_type === 'deferred' ? req.deferral_months : 0;
  let balance = d(req.purchase_amount).minus(req.down_payment);
  if (deferral && req.deferral_interest_policy === 'capitalize') balance = balance.mul(rate.plus(1).pow(deferral)).toDecimalPlaces(2, ROUND);
  const principalBase = balance;
  const n = req.installments;
  const french = req.interest?.method === 'french' && rate.gt(0);
  const payment = french ? principalBase.mul(rate).div(d(1).minus(rate.plus(1).pow(-n))).toDecimalPlaces(2, ROUND) : null;
  const first = parseISO(req.first_due_date);
  return Array.from({ length: n }, (_, index) => {
    const interest = (french ? balance.mul(rate) : principalBase.mul(rate)).toDecimalPlaces(2, ROUND);
    // The last installment absorbs the rounding cents.
    const principal = index === n - 1 ? balance : payment ? payment.minus(interest) : principalBase.div(n).toDecimalPlaces(2, ROUND);
    const vat = interest.mul(vatRate).toDecimalPlaces(2, ROUND);
    balance = balance.minus(principal);
    const due = format(addMonths(first, index + deferral), 'yyyy-MM-dd');
    return {
      number: index + 1, due_date: due, due_month: due.slice(0, 7), principal: s(principal), interest: s(interest), vat: s(vat),
      total_amount: s(principal.plus(interest).plus(vat)), remaining_balance: s(balance),
    };
  });
}

export function previewPlan(req: PlanRequestDto): PlanPreviewDto | MockFailure {
  const debt = findDebt(req.debt_id);
  if (!debt) return accountNotFound();
  const invalid = validatePlan(req);
  if (invalid) return invalid;
  const rate = monthlyRate(req);
  const rows = schedule(req, rate);
  const sum = (key: 'interest' | 'vat' | 'total_amount') => rows.reduce((total, row) => total.plus(row[key]), d(0));
  const totalToPay = sum('total_amount');
  const monthly = d(rows[0]?.total_amount ?? 0);
  const adj = adjustment(debt, totalToPay, monthly);
  const blocking: BlockingReasonDto[] = [];
  // Loans have no credit limit, so only cards can exceed it.
  if (adj.available_credit_after !== null && debt.credit_limit !== null && d(adj.available_credit_after).lt(0)) blocking.push({ code: 'credit_limit_exceeded', message: `La compra excede tu crédito disponible (${fmtMoney(max0(d(debt.credit_limit).minus(debt.current_balance)))}).` });
  if (d(adj.monthly_payment_after).gt(adj.total_debt_after)) blocking.push({ code: 'monthly_payment_exceeds_debt', message: 'El pago mensual no puede ser mayor que la deuda total.' });
  return {
    debt_id: debt.id, account_name: debt.name, concept: req.concept, plan_type: req.plan_type,
    financed_amount: s(d(req.purchase_amount).minus(req.down_payment)), installments: req.installments, monthly_payment: s(monthly),
    total_interest: s(sum('interest')), total_vat: s(sum('vat')), total_to_pay: s(totalToPay),
    assumptions: {
      method: req.interest?.method ?? null, monthly_rate: req.interest ? rate.toFixed(6) : null, rounding: 'ROUND_HALF_UP',
      deferral_interest_policy: req.deferral_interest_policy, vat_applied: Boolean(req.interest?.vat_rate), disclaimer: DISCLAIMER,
    },
    installments_schedule: rows, account_adjustment: adj, can_apply: blocking.length === 0, blocking_reasons: blocking,
  };
}

function storePlan(req: PlanRequestDto, preview: PlanPreviewDto): PlanDto {
  const plan: PlanDto = {
    ...preview, id: crypto.randomUUID(), purchase_date: req.purchase_date, purchase_amount: req.purchase_amount,
    down_payment: req.down_payment, first_due_date: req.first_due_date, deferral_months: req.deferral_months,
    deferral_interest_policy: req.deferral_interest_policy, interest: req.interest, notes: req.notes,
    remaining_installments: req.installments, status: 'active', version: 1,
  };
  state.plans.set(plan.id, plan);
  for (const row of preview.installments_schedule) {
    state.items.push({
      id: crypto.randomUUID(), source_type: 'installment', plan_id: plan.id, installment_number: row.number, installments_total: plan.installments,
      debt_id: plan.debt_id, account_name: plan.account_name, concept: plan.concept, plan_type: plan.plan_type,
      due_month: row.due_month, due_date: row.due_date, principal: row.principal, interest: row.interest, vat: row.vat, total_amount: row.total_amount,
      paid_amount: '0.00', overpaid_amount: '0.00', paid_on: null, status: 'pending', version: 1, payments: [],
    });
  }
  return plan;
}

export function createPlan(req: PlanRequestDto): PlanDto | MockFailure {
  const preview = previewPlan(req);
  if (isFailure(preview)) return preview;
  const reason = preview.blocking_reasons[0];
  if (reason) return fail(422, reason.code, reason.message);
  apply(preview.account_adjustment);
  return storePlan(req, preview);
}

const planItems = (planId: string) => state.items.filter((item) => item.plan_id === planId);

function refreshPlan(plan: PlanDto) {
  plan.remaining_installments = planItems(plan.id).filter((item) => isOpen(item) && outstanding(item).gt(0)).length;
  if (plan.status === 'active' && plan.remaining_installments === 0) plan.status = 'completed';
}

export function closePlan(planId: string, version: number, action: 'cancel' | 'settle'): PlanDto | MockFailure {
  const plan = state.plans.get(planId);
  const debt = plan && findDebt(plan.debt_id);
  if (!plan || !debt) return fail(404, 'not_found', 'El plan no existe.');
  if (plan.version !== version) return fail(409, 'version_conflict', VERSION_CONFLICT);
  if (plan.status !== 'active') return fail(422, 'plan_not_active', 'Sólo un plan activo puede cancelarse o liquidarse.');
  const open = planItems(planId).filter((item) => isOpen(item) && outstanding(item).gt(0));
  const remaining = open.reduce((sum, item) => sum.plus(outstanding(item)), d(0));
  const adj = adjustment(debt, remaining.neg(), d(plan.monthly_payment).neg());
  apply(adj);
  for (const item of open) { item.status = action === 'cancel' ? 'voided' : 'settled'; item.version += 1; }
  Object.assign(plan, { status: action === 'cancel' ? 'cancelled' : 'settled', remaining_installments: 0, account_adjustment: adj, version: plan.version + 1 });
  return plan;
}

export function updatePlan(planId: string, patch: { concept?: string; notes?: string | null; version?: number }): PlanDto | MockFailure {
  const plan = state.plans.get(planId);
  if (!plan) return fail(404, 'not_found', 'El plan no existe.');
  if (plan.version !== patch.version) return fail(409, 'version_conflict', VERSION_CONFLICT);
  // shortcut: the mock edits only concept and notes; the real API recalculates unpaid installments.
  if (patch.concept !== undefined) plan.concept = patch.concept;
  if (patch.notes !== undefined) plan.notes = patch.notes;
  plan.version += 1;
  for (const item of planItems(planId)) if (item.status === 'pending') item.concept = plan.concept;
  return plan;
}

export const getPlan = (planId: string) => state.plans.get(planId);

export const listPlans = (filter: { status: string | null; debt_id: string | null; plan_type: string | null }) =>
  [...state.plans.values()].filter((plan) => (!filter.status || plan.status === filter.status)
    && (!filter.debt_id || plan.debt_id === filter.debt_id) && (!filter.plan_type || plan.plan_type === filter.plan_type));

export function planInstallments(planId: string) {
  const plan = state.plans.get(planId);
  if (!plan) return undefined;
  return planItems(planId).flatMap((item) => {
    const row = plan.installments_schedule.find((entry) => entry.number === item.installment_number);
    return row ? [{ ...row, item_id: item.id, paid_amount: item.paid_amount, status: effectiveStatus(item) }] : [];
  });
}

// ---------- monthly items ----------

function effectiveStatus(item: MonthlyItemDto): MonthlyItemDto['status'] {
  return (item.status === 'pending' || item.status === 'partially_paid') && item.due_date < state.today() ? 'overdue' : item.status;
}

const present = (item: MonthlyItemDto): MonthlyItemDto => ({ ...item, status: effectiveStatus(item), payments: [...(item.payments ?? [])] });
const sumOf = (items: MonthlyItemDto[], pick: (item: MonthlyItemDto) => Decimal.Value) => items.reduce((sum, item) => sum.plus(pick(item)), d(0));

function totalsOf(items: MonthlyItemDto[]): MonthTotalsDto {
  const counted = items.filter(isOpen);
  return {
    total: s(sumOf(counted, (item) => item.total_amount)),
    paid: s(sumOf(items, (item) => item.paid_amount)),
    pending: s(sumOf(counted, outstanding)),
    overdue: s(sumOf(counted.filter((item) => effectiveStatus(item) === 'overdue'), outstanding)),
    interest_total: s(sumOf(counted, (item) => item.interest)),
  };
}

export function monthView(month: string, debtId: string | null) {
  const items = state.items.filter((item) => item.due_month === month && (!debtId || item.debt_id === debtId))
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const debtIds = [...new Set(items.map((item) => item.debt_id))];
  return {
    month, currency: 'MXN', totals: totalsOf(items),
    by_account: debtIds.flatMap((id) => {
      const debt = mockDebts.find((entry) => entry.id === id);
      if (!debt) return [];
      const own = items.filter((item) => item.debt_id === id);
      const { total, paid, pending } = totalsOf(own);
      return [{
        debt_id: id, account_name: debt.name, total, paid, pending,
        total_debt: debt.current_balance, assigned_pending: s(assignedPending(id)), unassigned: s(unassigned(debt)), items: own.map(present),
      }];
    }),
  };
}

export function summary(from: string, to: string) {
  const months: Array<{ month: string } & Omit<MonthTotalsDto, 'overdue'>> = [];
  for (let cursor = parseISO(`${from}-01`); format(cursor, 'yyyy-MM') <= to && months.length < 24; cursor = addMonths(cursor, 1)) {
    const month = format(cursor, 'yyyy-MM');
    const { total, paid, pending, interest_total } = totalsOf(state.items.filter((item) => item.due_month === month));
    months.push({ month, total, paid, pending, interest_total });
  }
  return { from, to, months };
}

export function upcoming(days: number) {
  const today = state.today();
  const until = format(addDays(parseISO(today), days), 'yyyy-MM-dd');
  return { items: state.items.filter((item) => isOpen(item) && outstanding(item).gt(0) && item.due_date >= today && item.due_date <= until)
    .sort((a, b) => a.due_date.localeCompare(b.due_date)).map(present) };
}

// ---------- payments ----------

function recomputeItem(item: MonthlyItemDto) {
  const paid = d(item.paid_amount);
  const total = d(item.total_amount);
  item.overpaid_amount = s(max0(paid.minus(total)));
  if (isOpen(item)) item.status = paid.isZero() ? 'pending' : paid.lt(total) ? 'partially_paid' : paid.gt(total) ? 'overpaid' : 'paid';
  item.paid_on = (item.payments ?? []).filter((payment) => payment.status === 'active').at(-1)?.paid_on ?? null;
  item.version += 1;
}

const invalidAmount = () => fail(422, 'validation_error', 'Revisa el monto.', [{ field: 'amount', message: 'El monto debe ser mayor a cero.' }]);

export function registerPayment(itemId: string, body: { amount: string; paid_on: string; note: string | null }): PaymentDto | MockFailure {
  const item = state.items.find((entry) => entry.id === itemId);
  const debt = item && findDebt(item.debt_id);
  if (!item || !debt) return fail(404, 'not_found', 'El renglón no existe.');
  if (!isOpen(item)) return fail(422, 'item_closed', 'Este renglón está anulado o liquidado.');
  if (!isMoney(body.amount) || d(body.amount).lte(0)) return invalidAmount();
  const adj = adjustment(debt, d(body.amount).neg(), d(0));
  apply(adj);
  const entry: ItemPaymentDto = { id: crypto.randomUUID(), amount: s(d(body.amount)), paid_on: body.paid_on, status: 'active' };
  item.payments = [...(item.payments ?? []), entry];
  item.paid_amount = s(d(item.paid_amount).plus(body.amount));
  recomputeItem(item);
  const plan = item.plan_id ? state.plans.get(item.plan_id) : undefined;
  if (plan) refreshPlan(plan);
  const payment: PaymentDto = { ...entry, item_id: item.id, overpaid_amount: item.overpaid_amount, created_at: new Date().toISOString(), account_adjustment: adj };
  state.payments.set(payment.id, payment);
  return payment;
}

export function voidPayment(itemId: string, paymentId: string): PaymentDto | MockFailure {
  const item = state.items.find((entry) => entry.id === itemId);
  const payment = state.payments.get(paymentId);
  const debt = item && findDebt(item.debt_id);
  if (!item || !payment || !debt || payment.item_id !== itemId) return fail(404, 'not_found', 'El pago no existe.');
  if (payment.status === 'voided') return fail(422, 'payment_voided', 'Este pago ya estaba anulado.');
  const adj = adjustment(debt, d(payment.amount), d(0));
  apply(adj);
  Object.assign(payment, { status: 'voided', account_adjustment: adj });
  item.payments = (item.payments ?? []).map((entry) => (entry.id === paymentId ? { ...entry, status: 'voided' as const } : entry));
  item.paid_amount = s(max0(d(item.paid_amount).minus(payment.amount)));
  recomputeItem(item);
  return payment;
}

// ---------- manual charges ----------

type ChargeBody = { debt_id: string; concept: string; amount: string; due_date: string; notes: string | null };

export function createManualCharge(body: ChargeBody): MonthlyItemDto | MockFailure {
  const debt = findDebt(body.debt_id);
  if (!debt) return accountNotFound();
  if (!body.concept?.trim() || body.concept.length > 120) return fail(422, 'validation_error', 'Revisa los datos capturados.', [{ field: 'concept', message: 'El concepto debe tener entre 1 y 120 caracteres.' }]);
  if (!isMoney(body.amount) || d(body.amount).lte(0)) return invalidAmount();
  const left = unassigned(debt);
  if (d(body.amount).gt(left)) return fail(422, 'assigned_exceeds_debt', `El cargo excede lo que queda por asignar de la cuenta (${fmtMoney(left)}).`);
  const item: MonthlyItemDto = {
    id: crypto.randomUUID(), source_type: 'manual', plan_id: null, installment_number: null, installments_total: null,
    debt_id: debt.id, account_name: debt.name, concept: body.concept, plan_type: null,
    due_month: body.due_date.slice(0, 7), due_date: body.due_date, principal: s(d(body.amount)), interest: '0.00', vat: '0.00',
    total_amount: s(d(body.amount)), paid_amount: '0.00', overpaid_amount: '0.00', paid_on: null, status: 'pending', version: 1, payments: [],
  };
  state.items.push(item);
  return present(item);
}

export function updateManualCharge(chargeId: string, patch: Partial<Omit<ChargeBody, 'debt_id'>> & { version?: number }): MonthlyItemDto | MockFailure {
  const item = state.items.find((entry) => entry.id === chargeId && entry.source_type === 'manual');
  const debt = item && findDebt(item.debt_id);
  if (!item || !debt) return fail(404, 'not_found', 'El cargo no existe.');
  if (item.version !== patch.version) return fail(409, 'version_conflict', VERSION_CONFLICT);
  if (patch.amount !== undefined) {
    if (!isMoney(patch.amount) || d(patch.amount).lte(0)) return invalidAmount();
    const room = unassigned(debt).plus(outstanding(item));
    if (d(patch.amount).gt(room)) return fail(422, 'assigned_exceeds_debt', `El cargo excede lo que queda por asignar de la cuenta (${fmtMoney(room)}).`);
    item.total_amount = s(d(patch.amount));
    item.principal = item.total_amount;
  }
  if (patch.concept !== undefined) item.concept = patch.concept;
  if (patch.due_date !== undefined) { item.due_date = patch.due_date; item.due_month = patch.due_date.slice(0, 7); }
  recomputeItem(item);
  return present(item);
}

export function voidManualCharge(chargeId: string): MonthlyItemDto | MockFailure {
  const item = state.items.find((entry) => entry.id === chargeId && entry.source_type === 'manual');
  if (!item) return fail(404, 'not_found', 'El cargo no existe.');
  item.status = 'voided';
  item.version += 1;
  return present(item);
}

// ---------- idempotency & seed ----------

export function idempotent<T>(key: string | null, run: () => T): T {
  if (!key) return run();
  if (state.idempotent.has(key)) return state.idempotent.get(key) as T;
  const result = run();
  if (!isFailure(result)) state.idempotent.set(key, result);
  return result;
}

/** Restores the fictitious seed: one no-interest plan (first installment paid) and one manual charge. */
export function resetMonthlyPaymentsMocks(today?: string) {
  for (const debt of mockDebts) {
    const seed = SEED_BALANCES.get(debt.id);
    if (seed) Object.assign(debt, seed, { available_credit: availableAfter(debt, d(seed.current_balance)) });
  }
  state.plans.clear(); state.items.length = 0; state.payments.clear(); state.idempotent.clear();
  state.today = today ? () => today : () => format(new Date(), 'yyyy-MM-dd');
  const [card, loan] = mockDebts;
  if (!card || !loan) return;
  const seed: PlanRequestDto = {
    debt_id: card.id, concept: 'Compra de prueba', purchase_date: '2026-10-20', purchase_amount: '3000.00', down_payment: '0.00',
    plan_type: 'no_interest', installments: 3, first_due_date: '2026-11-15', deferral_months: 0, deferral_interest_policy: null, interest: null, notes: null,
  };
  const preview = previewPlan(seed);
  if (isFailure(preview)) return;
  const plan = storePlan(seed, preview); // pre-existing purchase: already part of the seeded total debt
  const first = planItems(plan.id)[0];
  if (first) {
    first.payments = [{ id: 'f1000000-0000-4000-8000-000000000001', amount: '1000.00', paid_on: '2026-11-14', status: 'active' }];
    first.paid_amount = '1000.00';
    recomputeItem(first);
    refreshPlan(plan);
  }
  state.items.push({
    id: 'm1000000-0000-4000-8000-000000000001', source_type: 'manual', plan_id: null, installment_number: null, installments_total: null,
    debt_id: loan.id, account_name: loan.name, concept: 'Pago del mes de prueba', plan_type: null, due_month: '2026-12', due_date: '2026-12-15',
    principal: '1500.00', interest: '0.00', vat: '0.00', total_amount: '1500.00', paid_amount: '0.00', overpaid_amount: '0.00',
    paid_on: null, status: 'pending', version: 1, payments: [],
  });
}

resetMonthlyPaymentsMocks();
