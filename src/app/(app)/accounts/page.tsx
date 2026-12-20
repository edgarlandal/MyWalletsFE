import { redirect } from 'next/navigation';
import { financeServerModule } from '@/modules/finance/server-module';
import type { Account } from '@/modules/finance/application/contracts';
import { AccountForm } from '@/modules/finance/presentation/account-form';
import { AccountList } from '@/modules/finance/presentation/account-list';
import { LoadErrorPanel } from '@/shared/presentation/load-error-panel';

export default async function AccountsPage() {
  let accounts: Account[] = [];
  let failed = false;
  try { accounts = await financeServerModule.getAccounts(); }
  catch (error) { if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired'); failed = true; }
  const heading = <div className="page-heading"><div><h1>Cuentas</h1><p>Administra tus saldos y productos financieros.</p></div></div>;
  if (failed) return <>{heading}<LoadErrorPanel title="No pudimos cargar tus cuentas" retryHref="/accounts" /></>;
  return <>{heading}
    <div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Tus cuentas</h2><span className="pill">{accounts.length} registradas</span></div>
      {accounts.length ? <AccountList accounts={accounts} /> : <div className="empty">Todavía no hay cuentas. Usa el formulario para agregar la primera.</div>}
    </section><AccountForm /></div>
  </>;
}
