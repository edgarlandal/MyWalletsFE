import { redirect } from 'next/navigation';
import { Plus, Landmark } from 'lucide-react';
import { financeServerModule } from '@/modules/finance/server-module';
import type { Account } from '@/modules/finance/application/contracts';
import { formatMoney } from '@/shared/domain/money';
import { AccountForm } from '@/modules/finance/presentation/account-form';

export default async function AccountsPage() {
  let accounts: Account[] = [];
  try { accounts = await financeServerModule.getAccounts(); }
  catch (error) { if (error instanceof Error && error.message === 'SESSION_EXPIRED') redirect('/api/session-expired'); }
  return <><div className="page-heading"><div><h1>Cuentas</h1><p>Administra tus saldos y productos financieros.</p></div></div>
    <div className="dashboard-grid"><section className="panel"><div className="panel-head"><h2>Tus cuentas</h2><span className="pill">{accounts.length} registradas</span></div>
      {accounts.length ? accounts.map((account) => <div className="account-row" key={account.id}><div className="account-name"><span className="account-icon"><Landmark size={17} /></span><span><strong>{account.name}</strong><small>{account.product_type} · {account.currency} · Tasa anual {new Intl.NumberFormat('es-MX',{style:'percent',minimumFractionDigits:2}).format(Number(account.annual_rate))}</small></span></div><span className="amount">{formatMoney(account.balance, account.currency)}</span></div>) : <div className="empty">Todavía no hay cuentas. Usa el formulario para agregar la primera.</div>}
    </section><AccountForm /></div>
  </>;
}
