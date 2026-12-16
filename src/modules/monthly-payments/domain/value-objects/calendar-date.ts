import { YearMonth } from './year-month';

/** Calendar date (YYYY-MM-DD) without a time zone, so a due date never shifts a day. */
export class CalendarDate {
  private constructor(readonly year: number, readonly month: number, readonly day: number) {}

  static parse(value: string): CalendarDate {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const [year, month, day] = [Number(match?.[1]), Number(match?.[2]), Number(match?.[3])];
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (!match || probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
      throw new RangeError(`Fecha inválida: ${value}`);
    }
    return new CalendarDate(year, month, day);
  }

  static isValid(value: string): boolean {
    try { CalendarDate.parse(value); return true; } catch { return false; }
  }

  static today(now: Date = new Date()): CalendarDate {
    return new CalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  addDays(count: number): CalendarDate {
    const date = new Date(Date.UTC(this.year, this.month - 1, this.day + count));
    return new CalendarDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  compare(other: CalendarDate): number {
    return this.toString() < other.toString() ? -1 : this.toString() > other.toString() ? 1 : 0;
  }

  get yearMonth(): YearMonth { return YearMonth.parse(this.toString().slice(0, 7)); }

  /** Local-midnight Date for display formatting only (date-fns / Intl). */
  toLocalDate(): Date { return new Date(this.year, this.month - 1, this.day); }

  toString(): string {
    return `${String(this.year).padStart(4, '0')}-${String(this.month).padStart(2, '0')}-${String(this.day).padStart(2, '0')}`;
  }
}
