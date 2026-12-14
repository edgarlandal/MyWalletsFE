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
  const amount = Money.from(value).amount;
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency }).format(amount.toNumber());
}
