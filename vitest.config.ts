import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      include: [
        'src/shared/domain/money.ts', 'src/shared/domain/rate.ts', 'src/modules/debts/application/use-cases.ts',
        'src/modules/monthly-payments/domain/**/*.ts', 'src/modules/monthly-payments/application/**/*.ts',
        'src/modules/identity/presentation/safe-destination.ts', 'src/shared/infrastructure/http/same-origin.ts', 'src/app/api/v1/**/route.ts',
      ],
      // Type-only files have no runtime code to cover.
      exclude: ['**/*.test.ts', 'src/modules/monthly-payments/domain/entities/**', 'src/modules/monthly-payments/application/dto/**', 'src/modules/monthly-payments/application/ports/**'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
