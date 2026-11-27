import { describe, expect, it } from 'vitest';
import { LOUPE_COC_PX, LOUPE_MAX_EXTRA_PX, loupeFactor, loupeSigma, MAX_LOUPE } from '../src/model/loupe';
import { derive } from '../src/model/derive';
import { initialState } from '../src/state/store';

describe('loupeFactor()', () => {
  it('makes the circle of confusion LOUPE_COC_PX wide on screen', () => {
    const coc = 1 / 1250;
    const m = loupeFactor(coc, 500);
    expect(coc * 500 * m).toBeCloseTo(LOUPE_COC_PX);
  });

  it('is at least 1 and at most MAX_LOUPE', () => {
    expect(loupeFactor(1 / 100, 5000)).toBe(1);
    expect(loupeFactor(1 / 1250, 10)).toBe(MAX_LOUPE);
    expect(loupeFactor(1 / 1250, 0)).toBe(1);
  });

  it('does not depend on digital zoom (the shown circle of confusion stays the same share of the frame)', () => {
    const share = (z: number) => {
      const d = derive({ ...initialState.camera, digitalZoom: z }, initialState.scene);
      return (d.cocMm * d.zoom.factor) / d.sensor.widthMm;
    };
    expect(share(4)).toBeCloseTo(share(1), 6);
  });
});

describe('loupeSigma()', () => {
  it('magnifies small blurs by about the full factor', () => {
    expect(loupeSigma(0.01, 8)).toBeCloseTo(0.08, 2);
  });
  it('adds at most LOUPE_MAX_EXTRA_PX to strong blurs', () => {
    expect(loupeSigma(30, 8) - 30).toBeLessThan(LOUPE_MAX_EXTRA_PX);
    expect(loupeSigma(30, 8) - 30).toBeGreaterThan(LOUPE_MAX_EXTRA_PX * 0.9);
  });
  it('keeps the order of blurs and changes nothing at factor 1', () => {
    for (let s = 0; s < 40; s += 0.5) expect(loupeSigma(s + 0.5, 8)).toBeGreaterThan(loupeSigma(s, 8));
    expect(loupeSigma(3, 1)).toBe(3);
  });
});
