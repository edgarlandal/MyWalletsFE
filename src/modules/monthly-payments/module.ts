import { HttpMonthlyPaymentsGateway } from './infrastructure/http-monthly-payments.gateway';
import { monthlyPaymentsKeys, writeInvalidations } from './infrastructure/query-keys';

/** Composition root: the only place that knows the HTTP adapter. Presentation imports this, never infrastructure. */
export const monthlyPaymentsModule = Object.assign(new HttpMonthlyPaymentsGateway(), { keys: monthlyPaymentsKeys, writeInvalidations });
