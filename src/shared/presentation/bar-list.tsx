import type { CSSProperties } from 'react';
import { MoneyText } from '@/shared/presentation/money-text';

export type BarListItem = { key: string; label: string; value: string };

/** Horizontal money bars with the value printed beside each bar (no hover needed). Server-renderable. */
export function BarList({ items, label, color, currency = 'MXN' }: { items: BarListItem[]; label: string; color: string; currency?: string }) {
  const size = (item: BarListItem) => Math.abs(Number(item.value));
  const max = Math.max(0, ...items.map(size));
  return <ul className="bar-list" aria-label={label} style={{ '--bar-color': color } as CSSProperties}>
    {items.map((item) => <li key={item.key}>
      <span className="bar-list-label">{item.label}</span>
      <span className="bar-list-track" aria-hidden="true"><span className="bar-list-bar" style={{ width: `${max ? (size(item) / max) * 100 : 0}%` }} /></span>
      <span className="amount"><MoneyText amount={item.value} currency={currency} /></span>
    </li>)}
  </ul>;
}
