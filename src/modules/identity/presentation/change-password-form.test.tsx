import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ChangePasswordForm } from './change-password-form';

const URL_PATH = '/api/v1/auth/change-password';
const wrong = 'La contraseña actual no es correcta';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

async function submit(current = 'una-clave-segura') {
  render(<ChangePasswordForm />);
  if (current) await userEvent.type(screen.getByLabelText('Contraseña actual'), current);
  await userEvent.type(screen.getByLabelText('Nueva contraseña'), 'Otra-clave-segura-1');
  await userEvent.type(screen.getByLabelText('Confirma la nueva contraseña'), 'Otra-clave-segura-1');
  await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
}

it('sends the current and the new password', async () => {
  const bodies: unknown[] = [];
  server.use(http.post(URL_PATH, async ({ request }) => { bodies.push(await request.json()); return new HttpResponse(null, { status: 204 }); }));
  await submit();
  expect(await screen.findByRole('status')).toHaveTextContent('Contraseña actualizada.');
  expect(bodies).toEqual([{ current_password: 'una-clave-segura', new_password: 'Otra-clave-segura-1' }]);
});

it('requires the current password before calling the API', async () => {
  await submit('');
  expect(await screen.findByText('Escribe tu contraseña actual.')).toBeInTheDocument();
});

it('shows a wrong current password under its field', async () => {
  server.use(http.post(URL_PATH, () => HttpResponse.json({ code: 'validation_error', message: 'x', fields: [{ field: 'current_password', message: wrong }] }, { status: 422 })));
  await submit();
  expect(await screen.findByText(wrong)).toBeInTheDocument();
  expect(screen.getByLabelText('Contraseña actual')).toHaveAccessibleDescription(wrong);
});

it('shows the message when the API names no field', async () => {
  server.use(http.post(URL_PATH, () => HttpResponse.json({ code: 'validation_error', message: wrong, fields: [] }, { status: 422 })));
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent(wrong);
});
