import type { ProjectionLength } from '../../domain/entities/month';
import type { YearMonth } from '../../domain/value-objects/year-month';
import type { MonthReader } from '../ports';

export const getMonth = (reader: MonthReader, month: YearMonth, debtId?: string) => reader.month(month.toString(), debtId);

/** Projection window starts at `from` and spans `length` calendar months, both ends included. */
export const getProjection = (reader: MonthReader, from: YearMonth, length: ProjectionLength) =>
  reader.summary(from.toString(), from.addMonths(length - 1).toString());

export const getUpcoming = (reader: MonthReader, days = 30) => reader.upcoming(days);
