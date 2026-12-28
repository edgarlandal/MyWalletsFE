'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, CalendarRange, ChartNoAxesCombined, CreditCard, HandCoins, KeyRound, Landmark, LogOut, WalletCards } from 'lucide-react';
import { NotificationCenter } from '@/modules/debts';
import { MaskAmountsToggle } from './money-text';

const links = [
  { href: '/dashboard', label: 'dashboard', icon: ChartNoAxesCombined },
  { href: '/ledger', label: 'ledger', icon: BookOpen },
  { href: '/accounts', label: 'accounts', icon: Landmark },
  { href: '/debts', label: 'debts', icon: CreditCard },
  { href: '/monthly-payments', label: 'monthlyPayments', icon: CalendarRange },
  { href: '/receivables', label: 'receivables', icon: HandCoins },
];

export function AppShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('navigation');
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/logout', { method: 'POST' });
      queryClient.clear();
      router.replace('/login');
      router.refresh();
    } finally { setBusy(false); }
  }

  return <div className="shell"><aside className="sidebar">
    <Link href="/dashboard" className="brand"><span className="brand-mark">m</span><span>MyWallets</span></Link>
    <div className="nav-label">{t('space')}</div><nav className="nav-list" aria-label={t('mainNavigation')}>
      {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`nav-link ${pathname === href || pathname.startsWith(`${href}/`) ? 'active' : ''}`} aria-current={pathname === href ? 'page' : undefined}><Icon size={17} strokeWidth={1.8} />{t(label)}</Link>)}
      <span className="nav-link" aria-disabled="true" title={t('comingSoon')}><WalletCards size={17} strokeWidth={1.8} />{t('yields')}</span>
    </nav>
    <div className="sidebar-foot">{t('privacyNote')}<br />{t('primaryCurrency')}</div>
  </aside><div className="main"><header className="topbar"><small>{t('profile')}</small><div className="top-actions"><MaskAmountsToggle /><NotificationCenter /><small className="desktop-only">{email}</small><Link href="/settings/password" className="button secondary" aria-label={t('changePassword')} title={t('changePassword')}><KeyRound size={15} /></Link><button onClick={logout} disabled={busy} className="button secondary logout-button" aria-label={t('logout')}><LogOut size={15} /> <span className="desktop-only">{t('logout')}</span></button></div></header><main className="content">{children}</main></div></div>;
}
