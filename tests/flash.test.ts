import { describe, expect, it } from 'vitest';
import { SENSORS } from '../src/data/sensors';
import { derive } from '../src/model/derive';
import {
  FLASH_MIN_POWER_STOPS,
  FLASH_TOO_CLOSE_STOPS,
  classifyFlashFreeze,
  flashDurationS,
  flashFullOffsetStops,
  flashMovementBlur,
  flashShare,
  ghostVisibility,
  flashIdealDistanceM,
  flashZone,
  litOffsetStops,
  ttlPowerReductionStops,
} from '../src/model/flash';
import { resolveMode } from '../src/model/modes';
import { FLASH_SYNC_S } from '../src/model/stops';
import type { CameraSettings } from '../src/model/types';
import { initialState } from '../src/state/store';

describe('flash', () => {
  it('guide number 12 at f/4 ISO 100 reaches 3 m', () => {
    expect(flashIdealDistanceM(12, 4, 100)).toBeCloseTo(3, 5);
    expect(flashIdealDistanceM(12, 4, 400)).toBeCloseTo(6, 5);
  });
  it('loses 2 stops per doubled distance', () => {
    expect(flashFullOffsetStops(12, 4, 100, 6)).toBeCloseTo(-2, 5);
  });
  it('TTL exposes the subject correctly within range', () => {
    const ambient = -4;
    const full = flashFullOffsetStops(12, 4, 100, 1.5); // +2 at full power
    const red = ttlPowerReductionStops(ambient, full);
    expect(litOffsetStops(ambient, full, red)).toBeCloseTo(0, 5);
  });
  it('TTL cannot help beyond range, and is capped at minimum power', () => {
    expect(ttlPowerReductionStops(-4, -3)).toBe(0);
    expect(ttlPowerReductionStops(-4, 20)).toBe(FLASH_MIN_POWER_STOPS);
  });
});

describe('flash zone', () => {
  it('is ordered and, in the dark, follows the pure guide-number model', () => {
    const z = flashZone(12, 2.8, 400, -20);
    const ideal = flashIdealDistanceM(12, 2.8, 400);
    expect(z.tooCloseM).toBeLessThan(z.maxRangeM);
    expect(z.maxRangeM).toBeLessThan(z.slightUnderM);
    expect(z.slightUnderM).toBeLessThan(z.strongUnderM);
    expect(z.maxRangeM).toBeCloseTo(ideal, 3);
    expect(z.slightUnderM).toBeCloseTo(ideal * Math.SQRT2, 3);
    expect(z.strongUnderM).toBeCloseTo(ideal * 2, 3);
    // Too close: +1 stop even at minimum power → 7 + 1 stops closer = 4 halvings.
    expect(z.tooCloseM).toBeCloseTo(ideal / 2 ** ((FLASH_MIN_POWER_STOPS + FLASH_TOO_CLOSE_STOPS) / 2), 3);
  });

  it('with enough ambient light shows how far the minimum-power fill flash still counts', () => {
    const ideal = flashIdealDistanceM(12, 8, 100);
    const z = flashZone(12, 8, 100, 0);
    expect(z.fill).toBe(true);
    expect(z.slightUnderM).toBe(Infinity);
    expect(z.tooCloseM).toBeLessThan(z.maxRangeM);
    // At maxRangeM the flash at minimum power gives 25 % of the light.
    const flashThere = flashFullOffsetStops(12, 8, 100, z.maxRangeM) - FLASH_MIN_POWER_STOPS;
    expect(flashShare(0, flashThere)).toBeCloseTo(0.25, 6);
    // Too close: ambient + minimum flash = +1 stop.
    expect(litOffsetStops(0, flashFullOffsetStops(12, 8, 100, z.tooCloseM), FLASH_MIN_POWER_STOPS)).toBeCloseTo(1, 6);
    expect(z.maxRangeM).toBeLessThan(ideal);
    // Ambient alone already a stop over: nothing is too close because of the flash.
    expect(flashZone(12, 8, 100, 1.5).tooCloseM).toBe(0);
    expect(flashZone(12, 8, 100, -20).fill).toBe(false);
  });

  it('ambient light extends the range and removes limits it already clears', () => {
    const dark = flashZone(12, 4, 100, -10);
    const dim = flashZone(12, 4, 100, -1.5); // 1.5 stops under without flash
    expect(dim.maxRangeM).toBeGreaterThan(dark.maxRangeM);
    expect(dim.slightUnderM).toBeGreaterThan(dark.slightUnderM);
    expect(dim.strongUnderM).toBe(Infinity); // never 2 stops under with ambient at −1.5
    const almost = flashZone(12, 4, 100, -0.5);
    expect(almost.slightUnderM).toBe(Infinity);
    expect(Number.isFinite(almost.tooCloseM)).toBe(true);
    expect(Number.isFinite(almost.maxRangeM)).toBe(true);
  });

  it('derive keeps the zone in sunlight with the flash forced on: it fires as fill flash', () => {
    const cam: CameraSettings = { ...initialState.camera, mode: 'M', flashOn: true, aperture: 8, shutterS: 1 / 250, iso: 100 };
    const sun = derive(cam, { ...initialState.scene, lightPresetId: 'sun' });
    expect(sun.flash!.zone.fill).toBe(true);
    expect(sun.flash!.powerReductionStops).toBe(FLASH_MIN_POWER_STOPS);
    const room = derive(cam, { ...initialState.scene, lightPresetId: 'livingRoom' });
    expect(room.flash!.zone.fill).toBe(false);
  });
});

describe('phone LED "flash"', () => {
  const phone: CameraSettings = { ...initialState.camera, sensorId: 'iphoneXR', focalLengthMm: 4.2, mode: 'P', flashOn: true };

  it('has no sync speed: in sun the phone still uses its fast electronic shutter', () => {
    const r = resolveMode(phone, SENSORS.iphoneXR, 15);
    expect(r.settings.flashOn).toBe(true);
    expect(r.settings.shutterS).toBeLessThan(FLASH_SYNC_S);
    const d = derive(phone, { ...initialState.scene, lightPresetId: 'sun' });
    expect(Math.abs(d.exposureOffsetStops)).toBeLessThan(0.5);
  });

  it('a camera flash does cap the shutter at the sync speed', () => {
    const r = resolveMode({ ...initialState.camera, mode: 'M', flashOn: true, shutterS: 1 / 4000 }, SENSORS.apsc, 10);
    expect(r.settings.shutterS).toBeCloseTo(FLASH_SYNC_S, 6);
    const p = resolveMode({ ...phone, mode: 'M', shutterS: 1 / 4000 }, SENSORS.iphoneXR, 10);
    expect(p.settings.shutterS).toBeCloseTo(1 / 4000, 8);
  });
});

describe('flash freezes movement', () => {
  it('the burst: 1/1000 s at full power, half per stop, never below 1/20000 s', () => {
    expect(flashDurationS(0)).toBeCloseTo(1 / 1000, 10);
    expect(flashDurationS(2)).toBeCloseTo(1 / 4000, 10);
    expect(flashDurationS(FLASH_MIN_POWER_STOPS)).toBeCloseTo(1 / 20000, 10);
  });

  it('names what the share means: no, faint or full ghost, or the flash hardly matters', () => {
    expect(classifyFlashFreeze(0.97, 2)).toBe('clean');
    expect(classifyFlashFreeze(0.85, 2)).toBe('faintGhost');
    expect(classifyFlashFreeze(0.5, 2)).toBe('ghost');
    expect(classifyFlashFreeze(0.1, 5)).toBe('ambient');
    expect(classifyFlashFreeze(0.1, 0)).toBe('outOfReach');
  });

  it('flash share and the ghost: faint ghosts do not count, strong ones fully', () => {
    expect(flashShare(-3, -3)).toBeCloseTo(0.5, 10);
    expect(flashShare(-Infinity, 0)).toBe(1);
    expect(ghostVisibility(0.04)).toBe(0);
    expect(ghostVisibility(0.15)).toBeCloseTo(0.5, 10);
    expect(ghostVisibility(0.5)).toBe(1);
    // No flash (share 0, burst = shutter): just the ambient smear.
    expect(flashMovementBlur(0, 40, 40)).toBe(40);
    expect(flashMovementBlur(0.97, 1.5, 40)).toBe(1.5);
    expect(flashMovementBlur(0.8, 1.5, 40)).toBeCloseTo(30, 10);
  });

  const scene = (lightPresetId: string, distanceM: number) => ({
    ...initialState.scene,
    lightPresetId,
    elements: initialState.scene.elements.map((e) =>
      e.id === 'person1' ? { ...e, motion: 'drive' as const, distanceM, visible: true } : e,
    ),
  });
  const car = (camera: Partial<CameraSettings>, light: string, distanceM: number) => {
    const d = derive(
      { ...initialState.camera, sensorId: 'fullFrame', lensId: 'pro24_70', focalLengthMm: 35, mode: 'M', autoIso: false, afTarget: 'person1', ...camera },
      scene(light, distanceM),
    );
    return { d, el: d.elements.find((e) => e.id === 'person1')! };
  };

  it('a car in the living room: the flash takes it from smeared to nearly sharp', () => {
    const without = car({ shutterS: 1 / 250, aperture: 11, iso: 3200, flashOn: false }, 'livingRoom', 4);
    const flash = car({ shutterS: 1 / 250, aperture: 11, iso: 3200, flashOn: true }, 'livingRoom', 4);
    expect(flash.d.exposureClass).toBe('ok');
    expect(flash.el.flashFreeze!.share).toBeGreaterThan(0.9);
    expect(without.el.movementBlur).toBeGreaterThan(10);
    expect(flash.el.movementBlur).toBeLessThan(2); // the burst itself still smears a little at 50 km/h, 4 m
    expect(flash.d.subject!.movementCls).toBe('slight');
  });

  it('fill flash in sun does not freeze: the ambient light dominates', () => {
    const { el } = car({ shutterS: 1 / 250, aperture: 8, iso: 100, flashOn: true }, 'sun', 4);
    expect(el.flashFreeze!.share).toBeLessThan(0.05);
    expect(el.movementBlur).toBeGreaterThan(10);
  });

  it('far beyond its reach the flash adds little light and freezes nothing', () => {
    const settings = { shutterS: 1 / 250, aperture: 4, iso: 800 };
    const { el } = car({ ...settings, flashOn: true }, 'nightStreet', 40);
    const without = car({ ...settings, flashOn: false }, 'nightStreet', 40).el;
    expect(el.flashFreeze!.share).toBeLessThan(0.75);
    expect(el.movementBlur).toBeCloseTo(without.movementBlur, 10);
  });

  it('panning still keeps the car sharp, flash or not', () => {
    const { el } = car({ shutterS: 1 / 30, aperture: 8, iso: 400, flashOn: true, motion: 'drive' }, 'livingRoom', 4);
    expect(el.movementBlur).toBe(0);
  });
});
