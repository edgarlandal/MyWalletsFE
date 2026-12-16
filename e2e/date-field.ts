import { expect, type Page } from '@playwright/test';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Picks a YYYY-MM-DD date in the shared DateField calendar, the way a person would (month, year, then day). */
export async function pickDate(page: Page, label: string, iso: string) {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  await page.getByRole('button', { name: new RegExp(`^${label}\\b`) }).click();
  const calendar = page.getByRole('dialog', { name: `Calendario: ${label}` });
  await calendar.getByRole('combobox', { name: 'Elegir el año' }).selectOption(String(year));
  await calendar.getByRole('combobox', { name: 'Elegir el mes' }).selectOption(String(month - 1));
  await calendar.getByRole('button', { name: new RegExp(`\\b${day} de ${MONTHS[month - 1]} de ${year}`) }).click();
  await expect(calendar).toBeHidden();
}
