import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';

const mp = 'src/modules/monthly-payments';
const noDebtsInternals = { group: ['@/modules/debts', '@/modules/debts/*'], message: 'Monthly Payments reads accounts only through AccountOptionsReader (GET /debts).' };

/** Layer boundaries for the Monthly Payments module, with ESLint's built-in rule (no extra plugin). */
const monthlyPaymentsBoundaries = [
  {
    files: [`${mp}/**/*.{ts,tsx}`],
    rules: { 'no-restricted-imports': ['error', { patterns: [noDebtsInternals] }] },
  },
  {
    files: [`${mp}/domain/**/*.ts`, `${mp}/application/**/*.ts`],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          noDebtsInternals,
          { group: ['react', 'react-*', 'next', 'next/*', '@tanstack/*'], message: 'Domain and application stay framework-free.' },
          { group: ['@/shared/infrastructure/*', '**/infrastructure/*', '**/presentation/*'], message: 'Domain and application depend on nothing outward.' },
        ],
      }],
      'no-restricted-globals': ['error', { name: 'fetch', message: 'I/O belongs to infrastructure adapters.' }],
    },
  },
  {
    files: [`${mp}/presentation/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [noDebtsInternals, { group: ['**/infrastructure/*', '@/shared/infrastructure/*'], message: 'Presentation gets adapters through module.ts.' }],
      }],
    },
  },
];

const eslintConfig = [...nextCoreWebVitals, ...monthlyPaymentsBoundaries];

export default eslintConfig;
