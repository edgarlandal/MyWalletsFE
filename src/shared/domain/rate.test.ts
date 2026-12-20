import { describe, expect, it } from 'vitest';
import { Rate } from './rate';

describe('Rate', () => {
  it('converts a percentage input to an API fraction without binary float arithmetic', () => {
    expect(Rate.fromPercentString('18.75').toApiString()).toBe('0.1875');
  });

  it('formats an API fraction as a percentage with the requested precision', () => {
    expect(Rate.fromApiString('0.1875').toPercentString(2)).toBe('18.75');
  });

  it('preserves small decimal rates', () => {
    expect(Rate.fromPercentString('0.0001').toApiString()).toBe('0.000001');
    expect(Rate.fromPercentString('0.000001').toApiString()).toBe('0.00000001');
  });
});
