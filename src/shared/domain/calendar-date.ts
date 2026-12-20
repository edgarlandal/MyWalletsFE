/** YYYY-MM-DD as "15 dic 2026", built from parts so the day never shifts with the time zone. */
export function formatCalendarDate(value: string | null, locale = 'es-MX'): string {
  if (!value) return '—';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return '—';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(year, month - 1, day));
}
