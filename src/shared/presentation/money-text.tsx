'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatMoney } from '@/shared/domain/money';
import { useMaskedAmounts } from './use-masked-amounts';

/** Every amount on screen goes through here or MoneyText; only fields being edited and confirmation toasts stay visible. */
export function useFormatMoney(): (amount: string, currency?: string) => string {
  const t = useTranslations('privacy');
  const [masked] = useMaskedAmounts();
  return (amount, currency) => (masked ? t('masked') : formatMoney(amount, currency));
}

/** Follows "Ocultar montos" unless `masked` is given. */
export function MoneyText({ amount, currency, masked }: { amount: string | null; currency?: string; masked?: boolean }) {
  const t = useTranslations('privacy');
  const [maskedSetting] = useMaskedAmounts();
  if (amount === null) return <span className="muted">—</span>;
  return <span>{masked ?? maskedSetting ? t('masked') : formatMoney(amount, currency)}</span>;
}

/** For texts the API writes with the amount inside, e.g. "Se registró un pago de 500.00 MXN". */
export function useMaskText(): (text: string) => string {
  const t = useTranslations('privacy');
  const [masked] = useMaskedAmounts();
  return (text) => (masked ? text.replace(/\$?\d[\d,]*(\.\d+)? MXN/g, t('masked')) : text);
}

export function MaskAmountsToggle() {
  const t = useTranslations('privacy');
  const [masked, setMasked] = useMaskedAmounts();
  const label = masked ? t('showAmounts') : t('hideAmounts');
  return <button className="button secondary" type="button" onClick={() => setMasked(!masked)} aria-pressed={masked} aria-label={label} title={label}>
    {masked ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />} <span className="desktop-only">{label}</span>
  </button>;
}
