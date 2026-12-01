import { describe, expect, it } from 'vitest';
import { BODY_PRICES, LENS_PRICES, TRIPOD_PRICES } from '../src/data/prices';
import { SENSOR_ORDER, SENSORS } from '../src/data/sensors';
import { costs, roundPrice } from '../src/model/costs';

describe('roundPrice', () => {
  it('rounds to two significant digits, at least to 5 €', () => {
    expect(roundPrice(0)).toBe(0);
    expect(roundPrice(32)).toBe(30);
    expect(roundPrice(33)).toBe(35);
    expect(roundPrice(450)).toBe(450);
    expect(roundPrice(1234)).toBe(1200);
    expect(roundPrice(37500)).toBe(38000);
  });
});

describe('costs', () => {
  it('sums camera, lens and tripod', () => {
    const c = costs('fullFrame', 'pro24_70', 'frozen', false);
    expect(c.camera).toEqual(BODY_PRICES.fullFrame.priceEur);
    expect(c.lens).toEqual({ id: 'pro24_70', priceEur: LENS_PRICES.pro24_70 });
    expect(c.tripod).toEqual(TRIPOD_PRICES.camera);
    const parts = [c.camera, c.lens!.priceEur, c.tripod!];
    expect(c.totalEur).toEqual([0, 1].map((i) => roundPrice(parts.reduce((a, p) => a + p[i], 0))));
  });

  it('high-end full frame costs more than mid-range, with the same lens', () => {
    const mid = costs('fullFrame', 'kit28_70', 'still', false);
    const pro = costs('fullFramePro', 'kit28_70', 'still', false);
    expect(pro.camera[0]).toBeGreaterThan(mid.camera[1]);
    expect(pro.lens).toEqual(mid.lens);
    expect(SENSORS.fullFramePro.widthMm).toBe(SENSORS.fullFrame.widthMm);
  });

  it('scales lens prices per system: cheaper for APS-C, dearer for digital medium format', () => {
    const ff = costs('fullFrame', 'prime85', 'still', false).lens!.priceEur;
    expect(costs('apsc', 'prime85', 'still', false).lens!.priceEur[1]).toBeLessThan(ff[1]);
    const mf = costs('mf4433', 'prime85', 'still', false).lens!.priceEur;
    expect(mf[0]).toBeGreaterThan(ff[0]);
    expect(mf[1]).toBeGreaterThan(ff[1]);
  });

  it('the theoretical lens is free', () => {
    expect(costs('mf4433', 'theoretical', 'still', false).lens).toEqual({ id: 'theoretical', priceEur: [0, 0] });
  });

  it('phones and compacts have their lens built in; old phones and film are used', () => {
    const phone = costs('iphoneXR', 'kit28_70', 'frozen', true);
    expect(phone.lens).toBeNull();
    expect(phone.used).toBe(true);
    expect(phone.tripod).toEqual(TRIPOD_PRICES.phone);
    expect(phone.totalEur).toEqual([0, 1].map((i) => roundPrice(BODY_PRICES.iphoneXR.priceEur[i] + TRIPOD_PRICES.phone[i])));
    expect(costs('oneInch', 'prime85', 'still', false).lens).toBeNull();
    expect(costs('film35', 'kit28_70', 'still', false).used).toBe(true);
  });

  it('adds film running costs per roll and frame, only for film', () => {
    expect(costs('fullFrame', 'kit28_70', 'still', false).film).toBeNull();
    expect(costs('film35', 'kit28_70', 'still', false).film?.perFrameEur).toBeCloseTo(0.9, 6);
    expect(costs('mf66', 'kit28_70', 'still', false).film?.perFrameEur).toBeCloseTo(3.1, 6);
    for (const id of SENSOR_ORDER) expect(!!costs(id, 'kit28_70', 'still', false).film, id).toBe(!!SENSORS[id].isFilm);
  });

  it('has a price for every camera type, with lenses unless built in', () => {
    for (const id of SENSOR_ORDER) {
      const b = BODY_PRICES[id];
      expect(b.priceEur[0], id).toBeLessThanOrEqual(b.priceEur[1]);
      expect(b.fixedLens || b.lensFactor > 0, id).toBe(true);
      expect(!!b.fixedLens, id).toBe(!!SENSORS[id].phoneCameras || id === 'oneInch');
    }
  });
});
