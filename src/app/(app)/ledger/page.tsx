import { redirect } from 'next/navigation';
import { financeServerModule } from '@/modules/finance/server-module';
import type { Account, Transaction } from '@/modules/finance/application/contracts';
import { MoneyText } from '@/shared/presentation/money-text';
import { TransactionForm } from '@/modules/finance/presentation/transaction-form';
import { LoadErrorPanel } from '@/shared/presentation/load-error-panel';

const kindLabels: Record<Transaction['kind'], string> = { income: 'Ingreso', expense: 'Gasto', interest: 'Interés abonado', fee: 'Comisión', adjustment: 'Ajuste' };

export default async function LedgerPage() {
  let accounts: Account[] = [];
  let transactions: Transaction[] = [];
  let failed = false;
  try { [accounts, transactions] = await Promise.all([financeServerModule.getAccounts(), financeServerModule.getTransactions(50)]); }
  catch (error) { if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired'); failed = true; }

  const heading = <div className="page-heading"><div><h1>Movimientos</h1><p>Consulta el registro de actividad de tus cuentas.</p></div></div>;
  if (failed) return <>{heading}<LoadErrorPanel title="No pudimos cargar tus movimientos" retryHref="/ledger" /></>;
  return <>{heading}
    <div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Libro financiero</h2><span className="pill">Últimos {transactions.length}</span></div>
      {transactions.length ? <div className="table-wrap"><table><thead><tr><th scope="col">Fecha</th><th scope="col">Movimiento</th><th scope="col">Categoría</th><th scope="col">Tipo</th><th scope="col">Monto</th></tr></thead><tbody>{transactions.map((item) => <tr key={item.id}><td>{item.effective_date}</td><td>{item.description}</td><td>{item.category ?? '—'}</td><td><span className="pill">{kindLabels[item.kind]}</span></td><td className="amount"><MoneyText amount={item.amount} /></td></tr>)}</tbody></table></div> : <div className="empty">Aún no hay movimientos registrados.</div>}
      <p className="disclaimer">Los ajustes de saldo son conciliaciones y no se consideran ingresos ni gastos.</p>
    </section><TransactionForm accounts={accounts.filter((account) => !account.is_archived)} /></div>
  </>;
}
