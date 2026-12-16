import Decimal from 'decimal.js';
import { AppError } from '@/shared/domain/errors';
import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type { DebtReader } from '../application/ports/debt-reader';
import type { DebtWriter } from '../application/ports/debt-writer';
import type {
  Amortization, CursorPage, Debt, DebtCycle, DebtFilters, DebtKind, DebtNotification, DebtPayment, DebtUpdateInput, DebtWriteInput,
  InstallmentPlan, InstallmentPlanInput, ItemList, NotificationFilters, PaymentCalendar, PaymentInput, ReminderSettings, StatementInput,
} from '../application/contracts';

/** The API serves credit cards under /cards and every other debt under /debts, with the same sub-routes. */
type Base = 'cards' | 'debts';
const baseOf = (kind: DebtKind): Base => (kind === 'credit_card' ? 'cards' : 'debts');

const LIST_LIMIT = 100;
/** Fields DebtUpdate accepts (extra fields are rejected with 422). */
const UPDATABLE_FIELDS = [
  'name', 'issuer_name', 'last_four_digits', 'credit_limit', 'original_amount', 'current_balance', 'monthly_payment',
  'statement_day', 'due_day', 'notes', 'ordinary_rate', 'ordinary_rate_unit', 'ordinary_rate_type', 'ordinary_rate_valid_from',
  'term_months', 'expected_version',
] as const;

type ApiReminderSettings = { statement_offsets: number[]; due_offsets: number[]; high_utilization_threshold: string | null; enabled: boolean };

const segment = encodeURIComponent;

function queryString(values: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) query.set(key, value);
  const result = query.toString();
  return result ? `?${result}` : '';
}

function send(method: 'POST' | 'PATCH' | 'PUT', body: unknown, idempotencyKey?: string): RequestInit {
  const init: RequestInit = { method, body: JSON.stringify(body) };
  if (idempotencyKey) init.headers = { 'Idempotency-Key': idempotencyKey };
  return init;
}

const isNotFound = (error: unknown) => error instanceof AppError && error.kind === 'notFound';

function toUiReminders(api: ApiReminderSettings): ReminderSettings {
  return {
    statement_reminder_enabled: api.enabled && api.statement_offsets.length > 0,
    payment_reminder_enabled: api.enabled && api.due_offsets.length > 0,
    days_before: [...new Set([...api.statement_offsets, ...api.due_offsets])].sort((a, b) => b - a),
    high_utilization_threshold: api.high_utilization_threshold,
  };
}

function toApiReminders(ui: ReminderSettings): ApiReminderSettings {
  return {
    statement_offsets: ui.statement_reminder_enabled ? ui.days_before : [],
    due_offsets: ui.payment_reminder_enabled ? ui.days_before : [],
    high_utilization_threshold: ui.high_utilization_threshold,
    enabled: ui.statement_reminder_enabled || ui.payment_reminder_enabled,
  };
}

// shortcut: the API has no search or sort, so they run over the fetched page (≤100 per source); move server-side when the API supports them.
function searchAndSort(items: Debt[], filters: DebtFilters): Debt[] {
  const term = filters.search?.trim().toLocaleLowerCase('es-MX');
  const found = term ? items.filter((debt) => `${debt.name} ${debt.issuer?.name ?? ''}`.toLocaleLowerCase('es-MX').includes(term)) : items;
  const direction = filters.direction === 'desc' ? -1 : 1;
  const compare = (a: Debt, b: Debt) => {
    if (filters.sort === 'name') return a.name.localeCompare(b.name, 'es-MX');
    if (filters.sort === 'balance') return new Decimal(a.current_balance).comparedTo(b.current_balance);
    // Due date: debts without one go last regardless of direction.
    if (!a.next_due_date || !b.next_due_date) return a.next_due_date ? -direction : b.next_due_date ? direction : 0;
    return a.next_due_date.localeCompare(b.next_due_date);
  };
  return [...found].sort((a, b) => compare(a, b) * direction);
}

export class DebtHttpRepository implements DebtReader, DebtWriter {
  private readonly bases = new Map<string, Base>();
  private readonly resolving = new Map<string, Promise<Base>>();

  private remember<T extends Debt>(debt: T): T {
    this.bases.set(debt.id, baseOf(debt.kind));
    return debt;
  }

  /** Which collection a debt id lives in; resolved once per id (concurrent detail queries share one lookup). */
  private base(debtId: string): Promise<Base> {
    const known = this.bases.get(debtId);
    if (known) return Promise.resolve(known);
    let pending = this.resolving.get(debtId);
    if (!pending) {
      pending = this.get(debtId).then((debt) => baseOf(debt.kind)).finally(() => this.resolving.delete(debtId));
      this.resolving.set(debtId, pending);
    }
    return pending;
  }

  private async path(debtId: string, rest = '') {
    return `${await this.base(debtId)}/${segment(debtId)}${rest}`;
  }

  // ---------- reads ----------

  async list(filters: DebtFilters): Promise<CursorPage<Debt>> {
    const sources: Base[] = !filters.kind ? ['cards', 'debts'] : [baseOf(filters.kind)];
    const single = sources.length === 1;
    const pages = await Promise.all(sources.map((base) => apiRequest<CursorPage<Debt>>(`${base}${queryString({
      kind: base === 'debts' ? filters.kind : undefined,
      status: filters.status,
      limit: String(LIST_LIMIT),
      // The API's next_cursor is the next offset. Merged lists (cards + loans) are not paginated.
      offset: single ? filters.cursor : undefined,
    })}`)));
    const items = searchAndSort(pages.flatMap((page) => page.items.map((debt) => this.remember(debt))), filters);
    return {
      items,
      next_cursor: single ? pages[0]?.next_cursor ?? null : null,
      total: filters.search ? items.length : pages.reduce((sum, page) => sum + page.total, 0),
    };
  }

  async get(debtId: string): Promise<Debt> {
    const known = this.bases.get(debtId);
    if (known) return this.remember(await apiRequest<Debt>(`${known}/${segment(debtId)}`));
    try {
      return this.remember(await apiRequest<Debt>(`cards/${segment(debtId)}`));
    } catch (error) {
      if (!isNotFound(error)) throw error;
      return this.remember(await apiRequest<Debt>(`debts/${segment(debtId)}`));
    }
  }

  async cycles(debtId: string) { return apiRequest<ItemList<DebtCycle>>(await this.path(debtId, '/cycles')); }
  async currentCycle(debtId: string) { return apiRequest<DebtCycle | null>(await this.path(debtId, '/cycles/current')); }
  async payments(debtId: string) { return apiRequest<ItemList<DebtPayment>>(await this.path(debtId, '/payments')); }
  async calendar(debtId: string) { return apiRequest<PaymentCalendar>(await this.path(debtId, '/payment-calendar')); }

  async amortization(debtId: string): Promise<Amortization> {
    if (await this.base(debtId) === 'cards') return { items: [], missing: [], assumptions: [] };
    return apiRequest<Amortization>(`debts/${segment(debtId)}/amortization`);
  }

  async installmentPlans(debtId: string): Promise<InstallmentPlan[]> {
    if (await this.base(debtId) === 'debts') return [];
    return (await apiRequest<ItemList<InstallmentPlan>>(`cards/${segment(debtId)}/installment-plans`)).items;
  }

  async reminderSettings(debtId: string) {
    return toUiReminders(await apiRequest<ApiReminderSettings>(await this.path(debtId, '/reminder-settings')));
  }

  async notifications(filters: NotificationFilters = {}): Promise<CursorPage<DebtNotification>> {
    // The API returns every notification at once; type/status filters run here.
    const { items } = await apiRequest<ItemList<DebtNotification>>('notifications');
    const filtered = items.filter((item) => (!filters.type || item.type === filters.type) && (!filters.status || item.status === filters.status));
    return { items: filtered, next_cursor: null, total: filtered.length };
  }

  // ---------- writes ----------

  async create(input: DebtWriteInput, idempotencyKey: string) {
    return this.remember(await apiRequest<Debt>(baseOf(input.kind), send('POST', input, idempotencyKey)));
  }

  async update(debtId: string, input: DebtUpdateInput) {
    const body = Object.fromEntries(UPDATABLE_FIELDS.filter((field) => input[field] !== undefined).map((field) => [field, input[field]]));
    return this.remember(await apiRequest<Debt>(await this.path(debtId), send('PATCH', body)));
  }

  async archive(debtId: string) {
    await apiRequest<void>(await this.path(debtId, '/archive'), send('POST', {}));
  }

  async saveStatement(debtId: string, cycleId: string, input: StatementInput) {
    return apiRequest<DebtCycle>(`cards/${segment(debtId)}/cycles/${segment(cycleId)}/statement`, send('PUT', input));
  }

  async registerPayment(debtId: string, input: PaymentInput, idempotencyKey: string) {
    return apiRequest<DebtPayment>(await this.path(debtId, '/payments'), send('POST', input, idempotencyKey));
  }

  async updatePayment(debtId: string, paymentId: string, input: Partial<PaymentInput>) {
    return apiRequest<DebtPayment>(await this.path(debtId, `/payments/${segment(paymentId)}`), send('PATCH', input));
  }

  async voidPayment(debtId: string, paymentId: string, reason: string) {
    await apiRequest<void>(await this.path(debtId, `/payments/${segment(paymentId)}/void`), send('POST', { reason }));
  }

  async applyCreditBalance(debtId: string, amount: string, cycleId: string, idempotencyKey: string) {
    return apiRequest<DebtCycle>(await this.path(debtId, `/credit-balance/apply${queryString({ cycle_id: cycleId })}`), send('POST', { amount }, idempotencyKey));
  }

  async createInstallmentPlan(debtId: string, input: InstallmentPlanInput) {
    return apiRequest<InstallmentPlan>(`cards/${segment(debtId)}/installment-plans`, send('POST', input));
  }

  async updateReminderSettings(debtId: string, input: ReminderSettings) {
    return toUiReminders(await apiRequest<ApiReminderSettings>(await this.path(debtId, '/reminder-settings'), send('PUT', toApiReminders(input))));
  }

  async markNotificationRead(notificationId: string) {
    await apiRequest<void>(`notifications/${segment(notificationId)}/read`, send('POST', {}));
  }

  async snoozeNotification(notificationId: string, until: string) {
    await apiRequest<void>(`notifications/${segment(notificationId)}/snooze`, send('POST', { snoozed_until: until }));
  }
}
