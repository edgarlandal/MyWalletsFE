/** Calendar month (YYYY-MM). Pure calendar arithmetic; no financial rules. */
export class YearMonth {
  private constructor(readonly year: number, readonly month: number) {}

  static parse(value: string): YearMonth {
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
    if (!match) throw new RangeError(`Mes inválido: ${value}`);
    return new YearMonth(Number(match[1]), Number(match[2]));
  }

  /** Lenient parse for URL params: null when missing or malformed. */
  static tryParse(value: string | null | undefined): YearMonth | null {
    try { return value ? YearMonth.parse(value) : null; } catch { return null; }
  }

  /** Uses the local calendar of `now`, which is what the user sees as "this month". */
  static current(now: Date = new Date()): YearMonth {
    return new YearMonth(now.getFullYear(), now.getMonth() + 1);
  }

  addMonths(count: number): YearMonth {
    const index = this.year * 12 + (this.month - 1) + count;
    return new YearMonth(Math.floor(index / 12), (index % 12 + 12) % 12 + 1);
  }

  next(): YearMonth { return this.addMonths(1); }
  previous(): YearMonth { return this.addMonths(-1); }
  equals(other: YearMonth): boolean { return this.toString() === other.toString(); }

  toString(): string {
    return `${String(this.year).padStart(4, '0')}-${String(this.month).padStart(2, '0')}`;
  }
}
