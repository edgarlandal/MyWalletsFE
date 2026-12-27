'use client';

import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMoney } from '@/shared/domain/money';
import { useMaskedAmounts } from '@/shared/presentation/use-masked-amounts';
import type { Amortization } from '../application/contracts';

// Categorical slots validated together (CVD ΔE 23.1, contrast ≥ 3:1 on white).
const PRINCIPAL = '#257de0';
const INTEREST = '#ec4647';
const axis = { tickLine: false, axisLine: false, tick: { fill: 'var(--muted)', fontSize: 12 } } as const;

/** Two charts, not one dual-axis chart: payment split per installment, then balance left over time. */
export function AmortizationChart({ items, currency }: { items: Amortization['items']; currency: string }) {
  const t = useTranslations('debts');
  const [masked] = useMaskedAmounts();
  const privacy = useTranslations('privacy');
  const money = (value: unknown) => (masked ? privacy('masked') : formatMoney(Number(value).toFixed(2), currency));
  const compact = (value: number) => (masked ? '' : new Intl.NumberFormat('es-MX', { notation: 'compact' }).format(value));
  const rows = items.map((row) => ({ number: row.number, principal: Number(row.principal), interest: Number(row.interest), remaining: Number(row.remaining_balance) }));
  const label = (n: unknown) => `${t('paymentNumber')} ${String(n)}`;
  const tooltip = { formatter: money, labelFormatter: label, cursor: { fill: 'var(--line)' } };

  return <div className="amortization-charts">
    <figure aria-label={t('paymentSplit')}>
      <figcaption>{t('paymentSplit')}</figcaption>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={rows} barCategoryGap={1}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="number" {...axis} minTickGap={16} />
          <YAxis {...axis} width={48} tickFormatter={compact} />
          <Tooltip {...tooltip} />
          <Legend iconType="square" />
          <Bar dataKey="principal" name={t('principal')} stackId="payment" fill={PRINCIPAL} stroke="var(--paper)" strokeWidth={1} />
          <Bar dataKey="interest" name={t('interest')} stackId="payment" fill={INTEREST} stroke="var(--paper)" strokeWidth={1} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </figure>
    <figure aria-label={t('remainingBalance')}>
      <figcaption>{t('remainingBalance')}</figcaption>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={rows}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="number" {...axis} minTickGap={16} />
          <YAxis {...axis} width={48} tickFormatter={compact} />
          <Tooltip {...tooltip} cursor={{ stroke: 'var(--muted)' }} />
          <Line dataKey="remaining" name={t('remainingBalance')} stroke="var(--debt)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  </div>;
}
