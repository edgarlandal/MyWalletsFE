import { redirect } from 'next/navigation';
import { financeServerModule } from '@/modules/finance/server-module';
import type { Account, Transaction } from '@/modules/finance/application/contracts';
import { formatMoney } from '@/shared/domain/money';
import { TransactionForm } from '@/modules/finance/presentation/transaction-form';

const kindLabels: Record<Transaction['kind'], string> = { income: 'Ingreso', expense: 'Gasto', interest: 'Interés abonado', fee: 'Comisión', adjustment: 'Ajuste' };

export default async function LedgerPage() {
  let accounts: Account[] = [];
  let transactions: Transaction[] = [];
  try { [accounts, transactions] = await Promise.all([financeServerModule.getAccounts(), financeServerModule.getTransactions(50)]); }
  catch (error) { if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired'); }

  return <><div className="page-heading"><div><h1>Movimientos</h1><p>Consulta el registro de actividad de tus cuentas.</p></div></div>
    <div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Libro financiero</h2><span className="pill">Últimos {transactions.length}</span></div>
      {transactions.length ? <div className="table-wrap"><table><thead><tr><th scope="col">Fecha</th><th scope="col">Movimiento</th><th scope="col">Categoría</th><th scope="col">Tipo</th><th scope="col">Monto</th></tr></thead><tbody>{transactions.map((item) => <tr key={item.id}><td>{item.effective_date}</td><td>{item.description}</td><td>{item.category ?? '—'}</td><td><span className="pill">{kindLabels[item.kind]}</span></td><td className="amount">{formatMoney(item.amount)}</td></tr>)}</tbody></table></div> : <div className="empty">Aún no hay movimientos registrados.</div>}
      <p className="disclaimer">Los ajustes de saldo son conciliaciones y no se consideran ingresos ni gastos.</p>
    </section><TransactionForm accounts={accounts.filter((account) => !account.is_archived)} /></div>
  </>;
}
