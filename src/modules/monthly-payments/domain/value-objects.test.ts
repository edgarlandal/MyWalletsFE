import { describe, expect, it } from 'vitest';
import { CalendarDate } from './value-objects/calendar-date';
import { YearMonth } from './value-objects/year-month';

describe('YearMonth', () => {
  it('parses, formats and navigates across year boundaries', () => {
    const december = YearMonth.parse('2026-12');
    expect(december.next().toString()).toBe('2027-01');
    expect(december.previous().toString()).toBe('2026-11');
    expect(YearMonth.parse('2027-01').addMonths(-13).toString()).toBe('2025-12');
    expect(december.addMonths(11).toString()).toBe('2027-11');
    expect(december.equals(YearMonth.parse('2026-12'))).toBe(true);
  });

  it('rejects malformed months and parses URL params leniently', () => {
    expect(() => YearMonth.parse('2026-13')).toThrow(RangeError);
    expect(() => YearMonth.parse('2026-1')).toThrow(RangeError);
    expect(YearMonth.tryParse('bad')).toBeNull();
    expect(YearMonth.tryParse(null)).toBeNull();
    expect(YearMonth.tryParse('2026-05')?.toString()).toBe('2026-05');
  });

  it('uses the local calendar for the current month', () => {
    expect(YearMonth.current(new Date(2026, 11, 31, 23, 59)).toString()).toBe('2026-12');
  });
});

describe('CalendarDate', () => {
  it('keeps calendar dates without time-zone shifts', () => {
    const date = CalendarDate.parse('2026-12-15');
    expect(date.toString()).toBe('2026-12-15');
    expect(date.toLocalDate().getDate()).toBe(15);
    expect(date.yearMonth.toString()).toBe('2026-12');
  });

  it('rejects impossible dates', () => {
    expect(() => CalendarDate.parse('2026-02-30')).toThrow(RangeError);
    expect(CalendarDate.isValid('2026-13-01')).toBe(false);
    expect(CalendarDate.isValid('15/12/2026')).toBe(false);
    expect(CalendarDate.isValid('2028-02-29')).toBe(true);
  });

  it('adds days and compares', () => {
    const date = CalendarDate.parse('2026-12-30');
    expect(date.addDays(3).toString()).toBe('2027-01-02');
    expect(date.compare(CalendarDate.parse('2026-12-31'))).toBe(-1);
    expect(date.compare(CalendarDate.parse('2026-12-01'))).toBe(1);
    expect(date.compare(CalendarDate.parse('2026-12-30'))).toBe(0);
    expect(CalendarDate.today(new Date(2026, 11, 14, 23, 30)).toString()).toBe('2026-12-14');
  });
});
