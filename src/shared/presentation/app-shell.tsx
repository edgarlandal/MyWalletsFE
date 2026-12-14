'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { BookOpen, ChartNoAxesCombined, CreditCard, Landmark, LogOut, WalletCards } from 'lucide-react';

const links = [
  { href: '/dashboard', label: 'Resumen', icon: ChartNoAxesCombined },
  { href: '/ledger', label: 'Movimientos', icon: BookOpen },
  { href: '/accounts', label: 'Cuentas', icon: Landmark },
];

export function AppShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return <div className="shell"><aside className="sidebar">
    <Link href="/dashboard" className="brand"><span className="brand-mark">m</span><span>MyWallets</span></Link>
    <div className="nav-label">Tu espacio</div><nav className="nav-list" aria-label="Navegación principal">
      {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`nav-link ${pathname === href ? 'active' : ''}`} aria-current={pathname === href ? 'page' : undefined}><Icon size={17} strokeWidth={1.8} />{label}</Link>)}
      <span className="nav-link" aria-disabled="true" title="Disponible en una siguiente fase"><CreditCard size={17} strokeWidth={1.8} />Crédito y deudas</span>
      <span className="nav-link" aria-disabled="true" title="Disponible en una siguiente fase"><WalletCards size={17} strokeWidth={1.8} />Rendimientos</span>
    </nav>
    <div className="sidebar-foot">Tus datos financieros permanecen privados.<br />Moneda principal: MXN</div>
  </aside><div className="main"><header className="topbar"><small>Espacio personal</small><div className="top-actions"><small>{email}</small><button onClick={logout} disabled={busy} className="button secondary logout-button" aria-label="Cerrar sesión"><LogOut size={15} /> <span className="desktop-only">Salir</span></button></div></header><main className="content">{children}</main></div></div>;
}
