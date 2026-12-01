import { describe, expect, it } from 'vitest';
import { SENSORS } from '../src/data/sensors';
import { derive } from '../src/model/derive';
import { applyProgramShift, resolveMode } from '../src/model/modes';
import { FLASH_SYNC_S } from '../src/model/stops';
import type { CameraSettings, Scene } from '../src/model/types';
import { initialState } from '../src/state/store';

// Fast lens so tests aren't limited by the aperture; lens limits are tested in lens.test.ts.
const base: CameraSettings = { ...initialState.camera, sensorId: 'fullFrame', lensId: 'prime50', focalLengthMm: 50 };
const ff = SENSORS.fullFrame;

describe('modes', () => {
  it('Av keeps the aperture and picks a matching shutter (sun, f/8, ISO 100 → ~1/500)', () => {
    const r = resolveMode({ ...base, mode: 'Av', aperture: 8, iso: 100, autoIso: false }, ff, 15);
    expect(r.settings.aperture).toBe(8);
    expect(r.settings.shutterS).toBeCloseTo(1 / 500, 4);
    expect(r.autoFields.has('shutterS')).toBe(true);
    expect(r.autoFields.has('aperture')).toBe(false);
  });

  it('Tv keeps the shutter and picks an aperture', () => {
    const r = resolveMode({ ...base, mode: 'Tv', shutterS: 1 / 125, iso: 100, autoIso: false }, ff, 15);
    expect(r.settings.shutterS).toBeCloseTo(1 / 125, 6);
    expect(r.settings.aperture).toBe(16);
  });

  it('M changes nothing', () => {
    const s = { ...base, mode: 'M' as const, aperture: 2, shutterS: 1 / 4000, iso: 100 };
    const r = resolveMode(s, ff, 6);
    expect(r.settings).toEqual(s);
    expect(r.autoFields.size).toBe(0);
  });

  it('P with auto ISO raises ISO indoors instead of going below the handheld limit', () => {
    const r = resolveMode({ ...base, mode: 'P', autoIso: true, stabilized: false }, ff, 6);
    expect(r.settings.shutterS).toBeLessThanOrEqual(1 / 50 + 1e-9);
    expect(r.settings.iso).toBeGreaterThan(100);
  });

  it('auto mode fires the flash in a dark room and not in the sun', () => {
    expect(resolveMode({ ...base, lensId: 'kit28_70', mode: 'auto' }, ff, 3).settings.flashOn).toBe(true);
    expect(resolveMode({ ...base, mode: 'auto', flashOn: true }, ff, 15).settings.flashOn).toBe(false);
  });

  it('manual flash is clamped to sync speed', () => {
    const r = resolveMode({ ...base, mode: 'M', flashOn: true, shutterS: 1 / 4000 }, ff, 10);
    expect(r.settings.shutterS).toBeCloseTo(FLASH_SYNC_S, 6);
  });

  it('phones reach 1/10000 s in bright sun (electronic shutter); cameras stop at 1/4000 s', () => {
    const phone = resolveMode({ ...base, sensorId: 'iphoneXR', mode: 'auto' }, SENSORS.iphoneXR, 15);
    expect(phone.settings.shutterS).toBeLessThan(1 / 4000);
    const offset = 15 - Math.log2((1.8 * 1.8) / phone.settings.shutterS) + Math.log2(phone.settings.iso / 100);
    expect(Math.abs(offset)).toBeLessThan(0.2);
    // A camera in M can't be set faster than its mechanical shutter.
    const cam = resolveMode({ ...base, mode: 'M', shutterS: 1 / 16000 }, ff, 15);
    expect(cam.settings.shutterS).toBeCloseTo(1 / 4000, 8);
    expect(resolveMode({ ...base, mode: 'Av', aperture: 1.4 }, ff, 15).settings.shutterS).toBeGreaterThanOrEqual(1 / 4000);
  });

  it('film never changes the ISO by itself, not even in auto mode', () => {
    const film = SENSORS.film35;
    for (const mode of ['auto', 'P', 'Av', 'Tv'] as const) {
      const r = resolveMode({ ...base, sensorId: 'film35', mode, autoIso: true, iso: 400 }, film, 6);
      expect(r.settings.iso).toBe(400);
      expect(r.autoFields.has('iso')).toBe(false);
    }
    // Digital full frame of the same size does raise the ISO indoors.
    expect(resolveMode({ ...base, mode: 'Av', autoIso: true, iso: 100, aperture: 5.6 }, ff, 6).settings.iso).toBeGreaterThan(100);
  });

  it('a fast film in bright sun is no reason for auto mode to flash', () => {
    const film = SENSORS.film35;
    for (const iso of [1600, 12800]) {
      const r = resolveMode({ ...base, sensorId: 'film35', mode: 'auto', iso }, film, 15);
      expect(r.settings.flashOn).toBe(false);
      expect(r.settings.shutterS).toBeLessThan(FLASH_SYNC_S); // not capped at the sync speed
    }
    // Digital auto mode still flashes once it would need ISO 1600 on its own.
    expect(resolveMode({ ...base, lensId: 'kit28_70', mode: 'auto' }, ff, 5).settings.flashOn).toBe(true);
  });

  it('phones keep their fixed aperture in every mode', () => {
    const phone = SENSORS.iphoneXR;
    for (const mode of ['auto', 'P', 'Av', 'Tv', 'M'] as const) {
      const r = resolveMode({ ...base, sensorId: 'iphoneXR', mode, aperture: 8 }, phone, 12);
      expect(r.settings.aperture).toBe(1.8);
      expect(r.autoFields.has('aperture')).toBe(false);
    }
  });
});

describe('derive', () => {
  const scene: Scene = initialState.scene;

  it('the focused person is sharp, the background is not (wide open)', () => {
    const d = derive({ ...base, mode: 'Av', aperture: 1.8, focusDistanceM: 3 }, scene);
    const p1 = d.elements.find((e) => e.id === 'person1')!;
    const bg = d.elements.find((e) => e.id === 'background')!;
    expect(p1.relativeBlur).toBeLessThan(0.01);
    expect(bg.relativeBlur).toBeGreaterThan(5);
  });

  it('with flash in candle light, near people are lit and the background stays darker', () => {
    const d = derive(
      { ...base, lensId: 'kit28_70', mode: 'auto' },
      { ...scene, lightPresetId: 'candle' },
    );
    expect(d.settings.flashOn).toBe(true);
    const p1 = d.elements.find((e) => e.id === 'person1')!;
    const bg = d.elements.find((e) => e.id === 'background')!;
    expect(Math.abs(p1.exposureOffsetStops)).toBeLessThan(1);
    expect(bg.exposureOffsetStops).toBeLessThan(-1);
    expect(bg.exposureOffsetStops).toBeLessThan(p1.exposureOffsetStops - 1);
  });

  it('sensor size does not change the correct exposure, only noise', () => {
    const cam = { ...base, mode: 'M' as const, aperture: 2.8, shutterS: 1 / 125, iso: 400 };
    const a = derive({ ...cam, sensorId: 'fullFrame' }, scene);
    const b = derive({ ...cam, sensorId: 'mft' }, scene);
    expect(a.exposureOffsetStops).toBeCloseTo(b.exposureOffsetStops, 6);
    expect(b.noise.indexStops).toBeGreaterThan(a.noise.indexStops);
  });
});


describe('program shift', () => {
  const p = { ...base, mode: 'P' as const, autoIso: false, iso: 100, stabilized: true };

  it('trades aperture for time at the same exposure', () => {
    const r0 = resolveMode(p, ff, 15).settings;
    const r3 = resolveMode({ ...p, programShift: 3 }, ff, 15).settings;
    expect(r3.aperture).toBeGreaterThan(r0.aperture);
    expect(r3.shutterS).toBeGreaterThan(r0.shutterS);
    const ev = (n: number, t: number) => Math.log2((n * n) / t);
    expect(Math.abs(ev(r3.aperture, r3.shutterS) - ev(r0.aperture, r0.shutterS))).toBeLessThan(0.15);
    const back = resolveMode({ ...p, programShift: -3 }, ff, 15).settings;
    expect(back.aperture).toBeLessThan(r0.aperture);
  });

  it('stops at the ends of the lists', () => {
    expect(applyProgramShift(2, 1 / 100, -5, [1.4, 2, 2.8], [1 / 60, 1 / 100, 1 / 200])).toEqual({ aperture: 1.4, shutterS: 1 / 200 });
    expect(applyProgramShift(2, 1 / 100, 5, [1.4, 2, 2.8], [1 / 60, 1 / 100, 1 / 200])).toEqual({ aperture: 2.8, shutterS: 1 / 60 });
    expect(applyProgramShift(2, 1 / 100, 0, [1.4, 2, 2.8], [1 / 60, 1 / 100, 1 / 200])).toEqual({ aperture: 2, shutterS: 1 / 100 });
  });

  it('does nothing outside P', () => {
    const av = { ...p, mode: 'Av' as const, aperture: 4 };
    expect(resolveMode({ ...av, programShift: 4 }, ff, 15).settings.shutterS).toBe(resolveMode(av, ff, 15).settings.shutterS);
  });
});
