import { setupWorker } from 'msw/browser';
import { debtHandlers } from './debt-handlers';
import { monthlyPaymentsHandlers } from './monthly-payments-handlers';

export const mockApiWorker = setupWorker(...debtHandlers, ...monthlyPaymentsHandlers);
