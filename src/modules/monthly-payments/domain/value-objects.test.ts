import { describe, expect, it } from 'vitest';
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
