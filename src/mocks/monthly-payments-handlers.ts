import { http, HttpResponse } from 'msw';
import type { PlanRequestDto } from '@/modules/monthly-payments/application/dto/api-contract';
import * as api from './monthly-payments-state';

const base = '/api/v1';
const pageSize = 10;

function respond(result: unknown, status = 200) {
  if (api.isFailure(result)) {
    const { status: errorStatus, ...error } = result;
    return HttpResponse.json({ ...error, request_id: `mock-${crypto.randomUUID().slice(0, 8)}` }, { status: errorStatus });
  }
  return HttpResponse.json(result as Record<string, unknown>, { status });
}

const notFound = () => respond(api.fail(404, 'not_found', 'No encontrado.'));
const body = async <T,>(request: Request) => (await request.json()) as T;
const key = (request: Request) => request.headers.get('Idempotency-Key');

export const monthlyPaymentsHandlers = [
  http.post(`${base}/installment-plans/preview`, async ({ request }) => respond(api.previewPlan(await body<PlanRequestDto>(request)))),
  http.post(`${base}/installment-plans`, async ({ request }) => {
    const input = await body<PlanRequestDto>(request);
    return respond(api.idempotent(key(request), () => api.createPlan(input)), 201);
  }),
  http.get(`${base}/installment-plans`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const items = api.listPlans({ status: params.get('status'), debt_id: params.get('debt_id'), plan_type: params.get('plan_type') });
    const start = Number(params.get('cursor') ?? 0) || 0;
    const next = start + pageSize < items.length ? String(start + pageSize) : null;
    return HttpResponse.json({ items: items.slice(start, start + pageSize), next_cursor: next, total: items.length });
  }),
  http.get(`${base}/installment-plans/:id`, ({ params }) => {
    const plan = api.getPlan(String(params.id));
    return plan ? HttpResponse.json(plan) : notFound();
  }),
  http.patch(`${base}/installment-plans/:id`, async ({ params, request }) =>
    respond(api.updatePlan(String(params.id), await body<Parameters<typeof api.updatePlan>[1]>(request)))),
  http.post(`${base}/installment-plans/:id/cancel`, async ({ params, request }) =>
    respond(api.closePlan(String(params.id), (await body<{ version: number }>(request)).version, 'cancel'))),
  http.post(`${base}/installment-plans/:id/settle`, async ({ params, request }) =>
    respond(api.closePlan(String(params.id), (await body<{ version: number }>(request)).version, 'settle'))),
  http.get(`${base}/installment-plans/:id/installments`, ({ params }) => {
    const items = api.planInstallments(String(params.id));
    return items ? HttpResponse.json({ items, next_cursor: null, total: items.length }) : notFound();
  }),

  http.post(`${base}/manual-charges`, async ({ request }) => {
    const input = await body<Parameters<typeof api.createManualCharge>[0]>(request);
    return respond(api.idempotent(key(request), () => api.createManualCharge(input)), 201);
  }),
  http.patch(`${base}/manual-charges/:id`, async ({ params, request }) =>
    respond(api.updateManualCharge(String(params.id), await body<Parameters<typeof api.updateManualCharge>[1]>(request)))),
  http.post(`${base}/manual-charges/:id/void`, ({ params }) => respond(api.voidManualCharge(String(params.id)))),

  http.get(`${base}/monthly-payments/summary`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const [from, to] = [params.get('from'), params.get('to')];
    if (!from || !to) return respond(api.fail(422, 'validation_error', 'Indica el rango de meses.'));
    return HttpResponse.json(api.summary(from, to));
  }),
  http.get(`${base}/monthly-payments/upcoming`, ({ request }) =>
    HttpResponse.json(api.upcoming(Number(new URL(request.url).searchParams.get('days') ?? 30)))),
  http.get(`${base}/monthly-payments`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const month = params.get('month');
    if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return respond(api.fail(422, 'validation_error', 'Mes inválido.', [{ field: 'month', message: 'Usa el formato AAAA-MM.' }]));
    }
    return HttpResponse.json(api.monthView(month, params.get('debt_id')));
  }),
  http.post(`${base}/monthly-payments/items/:itemId/payments`, async ({ params, request }) => {
    const input = await body<Parameters<typeof api.registerPayment>[1]>(request);
    return respond(api.idempotent(key(request), () => api.registerPayment(String(params.itemId), input)), 201);
  }),
  http.post(`${base}/monthly-payments/items/:itemId/payments/:paymentId/void`, ({ params }) =>
    respond(api.voidPayment(String(params.itemId), String(params.paymentId)))),
];
