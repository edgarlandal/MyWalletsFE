'use client';

import { toCalendarString } from '@/shared/presentation/date-field';

export { Field, isMoney, isPositiveMoney, splitApiError } from '@/shared/presentation/form-helpers';
export const today = () => toCalendarString(new Date());
