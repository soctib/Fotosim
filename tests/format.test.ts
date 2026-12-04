import { describe, expect, it } from 'vitest';
import { flashPowerFraction, formatBurst } from '../src/ui/distance';

describe('flash formatting', () => {
  it('rounds the burst like a speedlight spec, without a thousands separator', () => {
    expect(formatBurst(1 / 2456)).toBe('1/2500 s');
    expect(formatBurst(1 / 12431)).toBe('1/12000 s');
    expect(formatBurst(1 / 1000)).toBe('1/1000 s');
  });

  it('names the power as a fraction, full power as null', () => {
    expect(flashPowerFraction(0.1)).toBeNull();
    expect(flashPowerFraction(4)).toBe('1/16');
    expect(flashPowerFraction(3.64)).toBe('1/12');
  });
});
