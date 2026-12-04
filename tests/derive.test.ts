import { describe, expect, it } from 'vitest';
import { SENSORS } from '../src/data/sensors';
import { PERSON_HEIGHT_M, derive } from '../src/model/derive';
import { focalOptions } from '../src/model/focal';
import { cropFactor, relativeBlur } from '../src/model/optics';
import { initialState } from '../src/state/store';

describe('derive().blurAt', () => {
  const d = derive(initialState.camera, initialState.scene);
  const { focalLengthMm: f, aperture: N, focusDistanceM: s } = d.settings;

  it('matches relativeBlur for the resolved settings', () => {
    for (const x of [0.5, 2, 7, 100]) {
      expect(d.blurAt(x)).toBeCloseTo(relativeBlur(f, N, s, x, SENSORS.apsc), 10);
    }
  });

  it('is zero at the focus distance and agrees with the elements', () => {
    expect(d.blurAt(s)).toBeCloseTo(0, 10);
    for (const el of d.elements) expect(d.blurAt(el.distanceM)).toBeCloseTo(el.relativeBlur, 10);
  });

  it('crosses 1 at the depth-of-field limits', () => {
    expect(d.blurAt(d.dof.nearM)).toBeCloseTo(1, 2);
    if (Number.isFinite(d.dof.farM)) expect(d.blurAt(d.dof.farM)).toBeCloseTo(1, 2);
  });
});

describe('derive() layout and gear', () => {
  it('photoBlur adds shake and the system blur to defocus and movement', () => {
    const scene = { ...initialState.scene, lightPresetId: 'sun' as const };
    const base = { ...initialState.camera, sensorId: 'fullFrame' as const, lensId: 'theoretical' as const, focalLengthMm: 161, mode: 'M' as const, afTarget: 'person1' as const };
    const p1 = (cam: Partial<typeof base>) => derive({ ...base, ...cam }, scene).elements.find((e) => e.id === 'person1')!;
    // Tripod, f/5.6, 1/1000 s: in focus and crisp.
    const ideal = p1({ aperture: 5.6, shutterS: 1 / 1000, motion: 'frozen' });
    expect(ideal.relativeBlur).toBeLessThan(0.05);
    expect(ideal.photoBlur).toBeLessThan(0.5);
    expect(ideal.photoBlur).toBeGreaterThan(Math.hypot(ideal.relativeBlur, ideal.movementBlur));
    // Handheld at 1/100 s without stabiliser, f/22: in focus, but shake, diffraction and sway add up beyond the limit.
    const soft = p1({ aperture: 22, shutterS: 1 / 100, motion: 'still', stabilized: false });
    expect(Math.hypot(soft.relativeBlur, soft.movementBlur)).toBeLessThan(1);
    expect(soft.photoBlur).toBeGreaterThan(1);
  });

  it('the camera sits at eye height, lower when the photographer drives', () => {
    const height = (motion: 'still' | 'drive') =>
      derive({ ...initialState.camera, motion }, initialState.scene).elements.map((e) => e.cameraHeightM);
    expect(height('still')).toEqual([1.65, 1.65, 1.65]);
    expect(height('drive')).toEqual([1.22, 1.22, 1.22]);
  });

  it('a driving person sits in a car; nobody else does', () => {
    const scene = {
      ...initialState.scene,
      elements: initialState.scene.elements.map((e) => (e.id === 'person1' ? { ...e, motion: 'drive' as const } : e)),
    };
    const inCar = Object.fromEntries(derive(initialState.camera, scene).elements.map((e) => [e.id, e.inCar]));
    expect(inCar).toEqual({ person1: true, person2: false, background: false });
  });

  it('heightFractionPerM scales a person to frameHeightFraction', () => {
    const d = derive(initialState.camera, initialState.scene);
    const p1 = d.elements.find((e) => e.id === 'person1')!;
    expect(p1.heightFractionPerM * PERSON_HEIGHT_M).toBeCloseTo(p1.frameHeightFraction, 10);
    const bg = d.elements.find((e) => e.id === 'background')!;
    expect(bg.heightFractionPerM).toBeGreaterThan(0);
    expect(bg.heightFractionPerM).toBeLessThan(p1.heightFractionPerM);
  });

  it('names the chosen lens, whatever the sensor', () => {
    for (const sensorId of ['mft', 'apsc', 'fullFrame', 'mf67'] as const) {
      const crop = cropFactor(SENSORS[sensorId]);
      const d = derive({ ...initialState.camera, sensorId, lensId: 'prime50', focalLengthMm: 50 / crop }, initialState.scene);
      expect(d.costs.lens?.id, sensorId).toBe('prime50');
    }
  });

  it('uses the phone camera picked by the focal length; phones have no lens price', () => {
    const tele = focalOptions(SENSORS.iphone15ProMax)[2];
    const d = derive({ ...initialState.camera, sensorId: 'iphone15ProMax', focalLengthMm: tele.realMm }, initialState.scene);
    expect(d.equivalentFocalMm).toBeCloseTo(120, 6);
    expect(d.maxAperture).toBe(2.8); // the tele camera, not the main one
    expect(d.costs.phone).toBe(true);
    expect(d.costs.lens).toBeNull();
    const fp = derive({ ...initialState.camera, sensorId: 'fairphone5', focalLengthMm: focalOptions(SENSORS.fairphone5)[1].realMm }, initialState.scene);
    expect(fp.maxAperture).toBe(1.9);
  });

  it('adds a tripod only when the photographer is on one', () => {
    const cam = { ...initialState.camera, sensorId: 'fullFrame' as const };
    expect(derive({ ...cam, motion: 'still' }, initialState.scene).costs.tripod).toBeNull();
    expect(derive({ ...cam, motion: 'frozen' }, initialState.scene).costs.tripod).not.toBeNull();
  });
});

describe('derive().blurFractionAt', () => {
  it('agrees with the elements and is zero at the focus', () => {
    const d = derive(initialState.camera, initialState.scene);
    for (const el of d.elements) expect(d.blurFractionAt(el.distanceM)).toBeCloseTo(el.blurFractionOfWidth, 12);
    expect(d.blurFractionAt(d.settings.focusDistanceM)).toBeCloseTo(0, 12);
  });

  it('85 mm f/1.4 at 0.8 m: nose sharp, eyes 3 cm behind clearly blurred', () => {
    const cam = { ...initialState.camera, sensorId: 'fullFrame' as const, lensId: 'prime85' as const, focalLengthMm: 85, aperture: 1.4, focusDistanceM: 0.77 };
    const d = derive(cam, initialState.scene);
    expect(d.blurAt(0.77)).toBeCloseTo(0, 10);
    expect(d.blurAt(0.8)).toBeGreaterThan(3); // eyes: several times the "sharp" limit
  });
});

describe('derive().autoIsoCapped', () => {
  const tv = { ...initialState.camera, lensId: 'kit28_70' as const, mode: 'Tv' as const, shutterS: 1 / 60, autoIso: true };
  const scene = (lightPresetId: string) => ({ ...initialState.scene, lightPresetId });

  it('names the limit when auto ISO is maxed out and the subject is still too dark', () => {
    const d = derive(tv, scene('candle'));
    expect(d.settings.iso).toBe(3200);
    expect(d.exposureClass.endsWith('Under')).toBe(true);
    expect(d.autoIsoCapped).toBe(3200);
  });

  it('is null when the exposure works out, or the ISO is set by hand', () => {
    expect(derive(tv, scene('cloudy')).autoIsoCapped).toBeNull();
    expect(derive({ ...tv, autoIso: false, iso: 3200 }, scene('candle')).autoIsoCapped).toBeNull();
  });
});
