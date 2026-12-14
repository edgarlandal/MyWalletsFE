import { describe, expect, it } from 'vitest';
import { formatMoney, Money } from './money';

describe('Money', () => {
  it('keeps decimal transport values and formats MXN explicitly', () => {
    const money = Money.from('12500.30');
    expect(money.toString()).toBe('12500.30');
    expect(formatMoney('12500.30', 'MXN')).toBe('MXN 12,500.30');
  });

  it('rejects values that are not valid decimal money', () => {
    expect(() => Money.from('12.345')).toThrow();
  });

  it('formats negative, whole, and alternative-currency values', () => {
    expect(formatMoney('-12.00', 'MXN')).toBe('-MXN 12.00');
    expect(formatMoney('12', 'USD')).toBe('USD 12.00');
    expect(formatMoney('0.00', 'MXN')).toBe('MXN 0.00');
  });
});
