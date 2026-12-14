import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus } from 'lucide-react';
import type { Account, DashboardSummary, Transaction } from '@/modules/finance/application/contracts';
import { financeServerModule } from '@/modules/finance/server-module';
import { formatMoney } from '@/shared/domain/money';

export default async function DashboardPage() {
  let summary: DashboardSummary;
  let accounts: Account[];
  let transactions: Transaction[];
  try {
    [summary, accounts, transactions] = await Promise.all([
      financeServerModule.getDashboardSummary(), financeServerModule.getAccounts(), financeServerModule.getTransactions(5),
    ]);
  } catch (error) {
    if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired');
    summary = { currency: 'MXN', account_count: '0', cash_balance: '0.00', estimated_daily_yield: '0.00' };
    accounts = [];
    transactions = [];
  }

  const latestAccounts = accounts.filter((account) => !account.is_archived).slice(0, 4);
  return <>
    <div className="page-heading"><div><h1>Tu dinero, en perspectiva</h1><p>Una vista clara de tus cuentas y movimientos recientes.</p></div><Link className="button" href="/ledger"><Plus size={17} /> Registrar movimiento</Link></div>
    <section className="stat-grid" aria-label="Resumen financiero">
      <article className="stat"><span className="stat-label">Saldo en tus cuentas</span><div className="stat-value">{formatMoney(summary.cash_balance, summary.currency)}</div><div className="stat-note"><span className="dot" /> Saldo capturado por ti</div></article>
      <article className="stat"><span className="stat-label">Cuentas activas</span><div className="stat-value">{summary.account_count}</div><div className="stat-note"><Landmark size={13} /> Productos financieros</div></article>
      <article className="stat"><span className="stat-label">Rendimiento diario</span><div className="stat-value">{formatMoney(summary.estimated_daily_yield, summary.currency)}</div><div className="stat-note"><span className="dot" /> Estimación, no abono</div></article>
      <article className="stat"><span className="stat-label">Actividad reciente</span><div className="stat-value">{transactions.length}</div><div className="stat-note">Movimientos registrados</div></article>
    </section>
    <section className="dashboard-grid">
      <article className="panel"><div className="panel-head"><h2>Tus cuentas</h2><Link className="muted" href="/accounts">Ver todas</Link></div>
        {latestAccounts.length ? latestAccounts.map((account) => <div className="account-row" key={account.id}><div className="account-name"><span className="account-icon"><Landmark size={17} /></span><span><strong>{account.name}</strong><small>{account.product_type} · MXN</small></span></div><span className="amount">{formatMoney(account.balance, account.currency)}</span></div>) : <div className="empty">Aún no tienes cuentas. <Link href="/accounts">Agrega tu primera cuenta</Link> para empezar.</div>}
      </article>
      <article className="panel"><div className="panel-head"><h2>Movimiento reciente</h2><Link className="muted" href="/ledger">Ver libro</Link></div>
        {transactions.length ? transactions.slice(0, 4).map((transaction) => <div className="transaction-row" key={transaction.id}><div className="account-name"><span className="account-icon">{transaction.kind === 'income' || transaction.kind === 'interest' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span><span><strong>{transaction.description}</strong><small>{transaction.effective_date} · {transaction.category ?? transaction.kind}</small></span></div><span className="amount">{formatMoney(transaction.amount)}</span></div>) : <div className="empty">Tus movimientos aparecerán aquí cuando registres uno.</div>}
        <div className="estimate-box"><small>Estimado para hoy</small><strong>{formatMoney(summary.estimated_daily_yield)}</strong><p className="disclaimer">Cálculo orientativo basado en saldos y tasas capturados. No representa un rendimiento abonado ni garantizado.</p></div>
      </article>
    </section>
  </>;
}
