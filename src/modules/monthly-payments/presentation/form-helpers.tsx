'use client';

import { CalendarDate } from '../domain/value-objects/calendar-date';

export { Field, isMoney, isPositiveMoney, splitApiError } from '@/shared/presentation/form-helpers';
export const today = () => CalendarDate.today().toString();
