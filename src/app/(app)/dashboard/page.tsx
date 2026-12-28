import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus } from 'lucide-react';
import type { Account, DashboardSummary, Transaction } from '@/modules/finance/application/contracts';
import { financeServerModule } from '@/modules/finance/server-module';
import type { DebtsSummary } from '@/modules/debts/application/contracts';
import { debtsServerModule } from '@/modules/debts/server-module';
import { formatCalendarDate } from '@/shared/domain/calendar-date';
import { MoneyText } from '@/shared/presentation/money-text';
import { LoadErrorPanel } from '@/shared/presentation/load-error-panel';
import { BarList } from '@/shared/presentation/bar-list';

export default async function DashboardPage() {
  let summary: DashboardSummary;
  let accounts: Account[];
  let transactions: Transaction[];
  // The debt panel is optional: if its endpoint fails the rest of the dashboard still renders, without the panel.
  const debts = debtsServerModule.getSummary().catch(() => null);
  try {
    [summary, accounts, transactions] = await Promise.all([
      financeServerModule.getDashboardSummary(), financeServerModule.getAccounts(), financeServerModule.getTransactions(5),
    ]);
  } catch (error) {
    if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired');
    return <>
      <div className="page-heading"><div><h1>Tu dinero, en perspectiva</h1><p>Una vista clara de tus cuentas y movimientos recientes.</p></div></div>
      <LoadErrorPanel title="No pudimos cargar tu resumen" retryHref="/dashboard" />
    </>;
  }

  const debtSummary = await debts;
  const activeAccounts = accounts.filter((account) => !account.is_archived);
  const latestAccounts = activeAccounts.slice(0, 4);
  return <>
    <div className="page-heading"><div><h1>Tu dinero, en perspectiva</h1><p>Una vista clara de tus cuentas y movimientos recientes.</p></div><Link className="button" href="/ledger"><Plus size={17} /> Registrar movimiento</Link></div>
    <section className="stat-grid" aria-label="Resumen financiero">
      <article className="stat"><span className="stat-label">Saldo en tus cuentas</span><div className="stat-value"><MoneyText amount={summary.cash_balance} currency={summary.currency} /></div><div className="stat-note"><span className="dot" /> Saldo capturado por ti</div></article>
      <article className="stat"><span className="stat-label">Cuentas activas</span><div className="stat-value">{summary.account_count}</div><div className="stat-note"><Landmark size={13} /> Productos financieros</div></article>
      <article className="stat"><span className="stat-label">Rendimiento diario</span><div className="stat-value"><MoneyText amount={summary.estimated_daily_yield} currency={summary.currency} /></div><div className="stat-note"><span className="dot" /> Estimación, no abono</div></article>
      <article className="stat"><span className="stat-label">Actividad reciente</span><div className="stat-value">{transactions.length}</div><div className="stat-note">Movimientos registrados</div></article>
    </section>
    {debtSummary && debtSummary.counts.cards + debtSummary.counts.loans > 0 && <DebtsPanel summary={debtSummary} />}
    {activeAccounts.length > 1 && <section className="panel dashboard-chart" aria-labelledby="dashboard-balance-title"><div className="panel-head"><h2 id="dashboard-balance-title">Saldo por cuenta</h2></div>
      <BarList label="Saldo por cuenta" color="var(--green)" items={[...activeAccounts].sort((a, b) => Number(b.balance) - Number(a.balance)).map((account) => ({ key: account.id, label: account.name, value: account.balance }))} />
    </section>}
    <section className="dashboard-grid">
      <article className="panel"><div className="panel-head"><h2>Tus cuentas</h2><Link className="muted" href="/accounts">Ver todas</Link></div>
        {latestAccounts.length ? latestAccounts.map((account) => <div className="account-row" key={account.id}><div className="account-name"><span className="account-icon"><Landmark size={17} /></span><span><strong>{account.name}</strong><small>{account.product_type} · MXN</small></span></div><span className="amount"><MoneyText amount={account.balance} currency={account.currency} /></span></div>) : <div className="empty">Aún no tienes cuentas. <Link href="/accounts">Agrega tu primera cuenta</Link> para empezar.</div>}
      </article>
      <article className="panel"><div className="panel-head"><h2>Movimiento reciente</h2><Link className="muted" href="/ledger">Ver libro</Link></div>
        {transactions.length ? transactions.slice(0, 4).map((transaction) => <div className="transaction-row" key={transaction.id}><div className="account-name"><span className="account-icon">{transaction.kind === 'income' || transaction.kind === 'interest' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><span><strong>{transaction.description}</strong><small>{transaction.effective_date} · {transaction.category ?? transaction.kind}</small></span></div><span className="amount"><MoneyText amount={transaction.amount} /></span></div>) : <div className="empty">Tus movimientos aparecerán aquí cuando registres uno.</div>}
        <div className="estimate-box"><small>Estimado para hoy</small><strong><MoneyText amount={summary.estimated_daily_yield} /></strong><p className="disclaimer">Cálculo orientativo basado en saldos y tasas capturados. No representa un rendimiento abonado ni garantizado.</p></div>
      </article>
    </section>
  </>;
}

function DebtsPanel({ summary }: { summary: DebtsSummary }) {
  const next = summary.next_due;
  const cards = summary.counts.cards;
  const loans = summary.counts.loans;
  const counts = [cards && `${cards} ${cards === 1 ? 'tarjeta' : 'tarjetas'}`, loans && `${loans} ${loans === 1 ? 'préstamo' : 'préstamos'}`].filter(Boolean).join(' · ');
  return <section className="panel dashboard-debts" aria-labelledby="dashboard-debts-title">
    <div className="panel-head"><h2 id="dashboard-debts-title">Tus deudas</h2><Link className="muted" href="/debts">Ver tarjetas y deudas</Link></div>
    <div className="dashboard-debts-grid">
      <div><span className="stat-label">Total en deudas</span><div className="stat-value"><MoneyText amount={summary.total_balance} currency={summary.currency} /></div><div className="stat-note">{counts}</div></div>
      {cards > 0 && <div><span className="stat-label">Para no generar intereses</span><div className="stat-value"><MoneyText amount={summary.this_period.no_interest_remaining_total} currency={summary.currency} /></div><div className="stat-note">Próximos 30 días</div></div>}
      <div><span className="stat-label">Próximo pago</span>{next ? <><div className="stat-value">{formatCalendarDate(next.due_date)}</div><div className="stat-note">{next.name} · <MoneyText amount={next.amount_due} currency={summary.currency} /> · <Link href={`/debts/${next.debt_id}`}>Pagar</Link></div></> : <><div className="stat-value">—</div><div className="stat-note">Sin pagos en 30 días</div></>}</div>
    </div>
    {cards > 0 && loans > 0 && <BarList label="Deuda por tipo" color="var(--debt)" currency={summary.currency} items={[
      { key: 'cards', label: 'Tarjetas', value: summary.cards.total_balance },
      { key: 'loans', label: 'Préstamos', value: summary.loans.total_balance },
    ]} />}
  </section>;
}
