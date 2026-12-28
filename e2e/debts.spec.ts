import { expect, test } from '@playwright/test';
import { pickDate } from './date-field';

// The proxy only checks that a session cookie exists; in mock mode (dev:mock) the layout uses a demo user.
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'mywallets_session', value: 'e2e-mock-session', url: baseURL ?? 'http://localhost:3000' }]);
});

test('creates a debt, captures its cycle, pays, records overpayment, and reads the alert', async ({ page }) => {
  await page.goto('/debts');
  await page.getByRole('button', { name: 'Agregar deuda' }).click();
  await page.getByLabel('Nombre o alias').fill('Tarjeta e2e ficticia');
  await page.getByLabel('Emisor o acreedor').fill('Emisor de pruebas');
  await page.getByLabel('Saldo actual (MXN)').fill('100.00');
  await page.getByLabel('Límite de crédito (MXN)').fill('1000.00');
  await page.getByLabel('Día de corte').fill('10');
  await page.getByLabel('Día límite de pago').fill('30');
  await page.getByRole('button', { name: 'Guardar deuda' }).click();
  await expect(page.getByRole('heading', { name: 'Tarjeta e2e ficticia' })).toBeVisible();
  // The list is sorted, so open the new card's own detail link.
  await page.locator('.debt-card-heading', { has: page.getByRole('heading', { name: 'Tarjeta e2e ficticia' }) }).getByRole('link', { name: 'Ver detalle' }).click();

  await page.getByRole('button', { name: 'Capturar estado de cuenta' }).click();
  // The API derives the statement dates from the card's statement and due days.
  await page.getByLabel('Saldo al corte (MXN)').fill('100.00');
  await page.getByLabel('Pago mínimo (MXN)').fill('10.00');
  await page.getByLabel('Pago para no generar intereses (MXN)').fill('100.00');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar estado de cuenta' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Monto del pago (MXN)').fill('100.00');
  await pickDate(page, 'Fecha de pago', '2026-12-13');
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar pago' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('Pagado', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Monto del pago (MXN)').fill('10.00');
  await pickDate(page, 'Fecha de pago', '2026-12-13');
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar pago' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Saldo a favor' })).toBeVisible();

  await page.getByRole('button', { name: 'Abrir notificaciones' }).click();
  await page.getByRole('button', { name: 'Marcar como leída' }).first().click();

  await page.getByRole('button', { name: 'Anular', exact: true }).first().click();
  const voidDialog = page.getByRole('alertdialog');
  await voidDialog.getByLabel('Motivo de la anulación').fill('Pago capturado por error');
  await voidDialog.getByRole('button', { name: 'Anular', exact: true }).click();
  await expect(voidDialog).toBeHidden();
  await expect(page.getByRole('cell', { name: 'Anulado' }).first()).toBeVisible();
});
