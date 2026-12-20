import { setupWorker } from 'msw/browser';
import { debtHandlers } from './debt-handlers';

export const mockApiWorker = setupWorker(...debtHandlers);
