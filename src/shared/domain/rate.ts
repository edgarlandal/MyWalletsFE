import Decimal from 'decimal.js';

/** API rates are fractions; input fields show percentage values to people. */
export class Rate {
  private constructor(private readonly fraction: Decimal) {}

  static fromApiString(value: string): Rate {
    return new Rate(new Decimal(value));
  }

  static fromPercentString(value: string): Rate {
    return new Rate(new Decimal(value).div(100));
  }

  toApiString(): string {
    return this.fraction.toString();
  }

  toPercentString(decimalPlaces = 2): string {
    return this.fraction.mul(100).toFixed(decimalPlaces);
  }
}
