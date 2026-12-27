import { expect, it } from 'vitest';
import { safeDestination } from './safe-destination';

const origin = 'https://wallet.example';

it.each(['/\\evil.example', '/\t/evil.example', '//evil.example', 'https://evil.example', '/.//evil.example', 'javascript:alert(1)', '', null])(
  'falls back to the dashboard for %j', (next) => expect(safeDestination(next, origin)).toBe('/dashboard'));

it('keeps an internal path with its query', () => {
  expect(safeDestination('/debts?kind=mortgage', origin)).toBe('/debts?kind=mortgage');
});
