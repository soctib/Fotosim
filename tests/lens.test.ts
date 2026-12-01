import { describe, expect, it } from 'vitest';
import { CAMERA_LENSES } from '../src/data/cameraLenses';
import { SENSORS } from '../src/data/sensors';
import { derive } from '../src/model/derive';
import { isZoom, lensMaxAperture, lensMaxApertureRaw, realZoomFor, resolveLensId } from '../src/model/lens';
import { resolveMode } from '../src/model/modes';
import { cropFactor } from '../src/model/optics';
import type { CameraSettings } from '../src/model/types';
import { initialState } from '../src/state/store';

const kit = CAMERA_LENSES.kit28_70;
const ff: CameraSettings = { ...initialState.camera, sensorId: 'fullFrame', focalLengthMm: 50 };

describe('lens max aperture', () => {
  it('kit zoom goes from f/3.5 wide to f/5.6 long, log-interpolated', () => {
    expect(lensMaxApertureRaw(kit, 28)).toBe(3.5);
    expect(lensMaxApertureRaw(kit, 70)).toBe(5.6);
    const mid = lensMaxApertureRaw(kit, 50);
    expect(mid).toBeGreaterThan(3.5);
    expect(mid).toBeLessThan(5.6);
  });

  it('rounds to the next selectable aperture that is not faster', () => {
    expect(lensMaxAperture(kit, 28)).toBe(3.5);
    expect(lensMaxAperture(kit, 50)).toBe(5); // raw ≈ 4.8
    expect(lensMaxAperture(kit, 70)).toBe(5.6);
    expect(lensMaxAperture(CAMERA_LENSES.pro24_70, 50)).toBe(2.8);
    expect(lensMaxAperture(CAMERA_LENSES.prime50, 50)).toBe(1.4);
  });
});

describe('modes respect the lens', () => {
  it('Av and M clamp a too-wide aperture to the lens limit', () => {
    for (const mode of ['Av', 'M'] as const) {
      const r = resolveMode({ ...ff, lensId: 'kit28_70', mode, aperture: 1.4 }, SENSORS.fullFrame, 13);
      expect(r.settings.aperture).toBe(5); // raw ≈ 4.8 at 50 mm
    }
  });

  it('P never opens wider than the lens allows, even at night', () => {
    const r = resolveMode({ ...ff, lensId: 'kit28_70', mode: 'P' }, SENSORS.fullFrame, 4);
    expect(r.settings.aperture).toBeGreaterThanOrEqual(4.5);
  });

  it('auto mode fires the flash in candle light with the kit zoom', () => {
    const r = resolveMode({ ...ff, lensId: 'kit28_70', mode: 'auto' }, SENSORS.fullFrame, 3);
    expect(r.settings.flashOn).toBe(true);
  });

  it('phones ignore the lens setting', () => {
    const phone = SENSORS.iphoneXR;
    const d = derive({ ...ff, sensorId: 'iphoneXR', lensId: 'kit28_70', focalLengthMm: 26 / cropFactor(phone) }, initialState.scene);
    expect(d.maxAperture).toBe(1.8);
    expect(d.settings.aperture).toBe(1.8);
  });

  it('derive exposes the limit for the UI', () => {
    expect(derive({ ...ff, lensId: 'pro24_70' }, initialState.scene).maxAperture).toBe(2.8);
  });
});

describe('lens ids', () => {
  it('the former lens types stand for the lens that fits the focal length', () => {
    expect(resolveLensId('kit', 50)).toBe('kit28_70');
    expect(resolveLensId('kit', 30)).toBe('kit28_70');
    expect(resolveLensId('kit', 14)).toBe('wide16_35');
    expect(resolveLensId('kit', 85)).toBe('tele70_300');
    expect(resolveLensId('kit', 400)).toBe('tele100_400');
    expect(resolveLensId('fastZoom', 300)).toBe('theoretical');
    expect(resolveLensId('prime', 50)).toBe('prime50');
    expect(resolveLensId('prime', 70)).toBe('prime85');
    expect(resolveLensId('prime', 250)).toBe('prime300');
    expect(resolveLensId('pro24_70', 400)).toBe('pro24_70');
    expect(resolveLensId('toString', 50)).toBeNull();
    expect(resolveLensId(3, 50)).toBeNull();
  });
  it('a real zoom covers every focal length of the theoretical lens', () => {
    for (let eq = 14; eq <= 400; eq++) {
      const l = CAMERA_LENSES[realZoomFor(eq)];
      expect(isZoom(l) && l.wideEqMm <= eq && eq <= l.teleEqMm, String(eq)).toBe(true);
    }
  });
  it('compacts use their built-in lens', () => {
    const d = derive({ ...ff, sensorId: 'oneInch', lensId: 'prime50', focalLengthMm: 50 / cropFactor(SENSORS.oneInch) }, initialState.scene);
    expect(d.maxAperture).toBeGreaterThan(3);
    expect(d.costs.lens).toBeNull();
  });
});
