import { expect, test } from '@playwright/test';

test('creates a debt, captures its cycle, pays, records overpayment, and reads the alert', async ({ page }) => {
  await page.goto('/debts');
  await page.getByRole('button', { name: 'Agregar deuda' }).click();
  await page.getByLabel('Nombre o alias').fill('Tarjeta e2e ficticia');
  await page.getByLabel('Emisor o acreedor').fill('Emisor de pruebas');
  await page.getByLabel('Saldo actual (MXN)').fill('100.00');
  await page.getByRole('button', { name: 'Guardar deuda' }).click();
  await expect(page.getByRole('heading', { name: 'Tarjeta e2e ficticia' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver detalle' }).first().click();

  await page.getByRole('button', { name: 'Capturar estado de cuenta' }).click();
  await page.getByLabel('Fecha de corte').fill('2026-12-10');
  await page.getByLabel('Fecha límite de pago').fill('2026-12-30');
  await page.getByLabel('Saldo al corte (MXN)').fill('100.00');
  await page.getByLabel('Pago mínimo (MXN)').fill('10.00');
  await page.getByLabel('Pago para no generar intereses (MXN)').fill('100.00');
  await page.getByRole('button', { name: 'Guardar deuda' }).click();

  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Monto del pago (MXN)').fill('100.00');
  await page.getByLabel('Fecha de pago').fill('2026-12-13');
  await page.getByRole('button', { name: 'Guardar deuda' }).click();
  await expect(page.getByText('Pagado')).toBeVisible();

  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Monto del pago (MXN)').fill('10.00');
  await page.getByLabel('Fecha de pago').fill('2026-12-13');
  await page.getByRole('button', { name: 'Guardar deuda' }).click();
  await expect(page.getByText('Saldo a favor')).toBeVisible();

  await page.getByRole('button', { name: 'Abrir notificaciones' }).click();
  await page.getByRole('button', { name: 'Marcar como leída' }).first().click();
});
