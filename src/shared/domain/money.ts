import Decimal from 'decimal.js';

/** Financial amounts remain decimal strings at transport and Decimal values in the domain. */
export class Money {
  readonly amount: Decimal;

  private constructor(value: Decimal.Value) {
    this.amount = new Decimal(value);
  }

  static from(value: string): Money {
    if (!/^-?\d+(\.\d{1,2})?$/.test(value)) throw new Error('El monto debe tener hasta dos decimales.');
    return new Money(value);
  }

  toString(): string {
    return this.amount.toFixed(2);
  }
}

export function formatMoney(value: string, currency = 'MXN'): string {
  const amount = Money.from(value);
  const fixed = amount.amount.toFixed(2);
  const dotIndex = fixed.indexOf('.');
  const integerPart = fixed.slice(0, dotIndex);
  const decimalPart = fixed.slice(dotIndex + 1);
  const isNegative = integerPart.startsWith('-');
  const unsignedInteger = isNegative ? integerPart.slice(1) : integerPart;
  const grouped = unsignedInteger.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNegative ? '-' : '';
  // Pesos read as "$12,500.30" in Mexico; other currencies keep their ISO code so they never pass for pesos.
  const symbol = currency === 'MXN' ? '$' : `${currency} `;
  return `${sign}${symbol}${grouped}.${decimalPart}`;
}
