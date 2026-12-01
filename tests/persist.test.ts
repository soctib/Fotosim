import { describe, expect, it } from 'vitest';
import { applySimple } from '../src/state/actions';
import { parseState } from '../src/state/persist';
import { initialState } from '../src/state/store';

const changed = {
  ...initialState,
  camera: { ...initialState.camera, sensorId: 'fullFrame' as const, aperture: 2.8, mode: 'P' as const, afTarget: 'person2' as const, programShift: -2 },
  scene: { ...initialState.scene, lightPresetId: 'dusk', backlight: true },
  ui: { ...initialState.ui, simple: false, showDetails: true, infoKey: 'graph' as const, controlView: 'sliders' as const, loupe: true },
};

describe('parseState', () => {
  it('round-trips a saved state', () => {
    expect(parseState(JSON.stringify(changed), initialState)).toEqual(changed);
  });

  it('returns null for missing or broken data', () => {
    expect(parseState(null, initialState)).toBeNull();
    expect(parseState('{nope', initialState)).toBeNull();
    expect(parseState('[]', initialState)).toBeNull();
    expect(parseState('{}', initialState)).toBeNull();
  });

  it('saves from before explicit lenses get the matching lens, and focal lengths the lens has', () => {
    const load = (camera: object) => parseState(JSON.stringify({ ...changed, camera: { ...changed.camera, ...camera } }), initialState)!.camera;
    expect(load({ lensId: 'kit', focalLengthMm: 200 })).toMatchObject({ lensId: 'tele70_300', focalLengthMm: 200 });
    expect(load({ lensId: 'fastZoom', focalLengthMm: 300 })).toMatchObject({ lensId: 'theoretical', focalLengthMm: 300 });
    const prime = load({ lensId: 'prime', focalLengthMm: 70 });
    expect(prime.lensId).toBe('prime85');
    expect(prime.focalLengthMm).toBeCloseTo(85, 6);
    expect(load({ lensId: 'macro' })).toEqual(initialState.camera);
  });

  it('drops unknown fields', () => {
    const extra = { ...changed, camera: { ...changed.camera, old: 1 }, junk: true };
    expect(parseState(JSON.stringify(extra), initialState)).toEqual(changed);
  });

  it('falls back to defaults for camera and scene together when one is invalid', () => {
    const removedSensor = { ...changed, camera: { ...changed.camera, sensorId: 'genericPhone' } };
    const s = parseState(JSON.stringify(removedSensor), initialState)!;
    expect(s.camera).toEqual(initialState.camera);
    expect(s.scene).toEqual(initialState.scene);
    expect(s.ui).toEqual(changed.ui);
  });

  it('rejects scenes whose elements differ from the defaults', () => {
    const fewer = { ...changed, scene: { ...changed.scene, elements: changed.scene.elements.slice(1) } };
    expect(parseState(JSON.stringify(fewer), initialState)!.scene).toEqual(initialState.scene);
    const badLight = { ...changed, scene: { ...changed.scene, lightPresetId: 'moon' } };
    expect(parseState(JSON.stringify(badLight), initialState)!.scene).toEqual(initialState.scene);
  });

  it('keeps the simplified setup as saved', () => {
    const simple = applySimple(initialState);
    expect(parseState(JSON.stringify(simple), initialState)).toEqual(simple);
  });
});

describe('parseState with older saves', () => {
  it('fills in movement missing from states saved before it existed', () => {
    const old = JSON.parse(JSON.stringify(changed));
    delete old.camera.motion;
    for (const e of old.scene.elements) delete e.motion;
    expect(parseState(JSON.stringify(old), initialState)).toEqual({
      ...changed,
      camera: { ...changed.camera, motion: initialState.camera.motion },
      scene: { ...changed.scene, elements: initialState.scene.elements.map((d, i) => ({ ...changed.scene.elements[i], motion: d.motion })) },
    });
  });

  it('rejects an unknown movement', () => {
    const bad = { ...changed, camera: { ...changed.camera, motion: 'fly' } };
    expect(parseState(JSON.stringify(bad), initialState)!.camera).toEqual(initialState.camera);
  });

  it('fills in the scanner missing from older states and rejects an unknown one', () => {
    const film = { ...changed, camera: { ...changed.camera, sensorId: 'film35' as const, scanner: 'drum' as const } };
    expect(parseState(JSON.stringify(film), initialState)!.camera.scanner).toBe('drum');
    const old = JSON.parse(JSON.stringify(changed));
    delete old.camera.scanner;
    expect(parseState(JSON.stringify(old), initialState)!.camera).toEqual(changed.camera);
    const bad = { ...changed, camera: { ...changed.camera, scanner: 'fax' } };
    expect(parseState(JSON.stringify(bad), initialState)!.camera).toEqual(initialState.camera);
  });

  it('fills in backlight missing from older states and rejects a wrong one', () => {
    const old = JSON.parse(JSON.stringify(changed));
    delete old.scene.backlight;
    expect(parseState(JSON.stringify(old), initialState)!.scene).toEqual({ ...changed.scene, backlight: false });
    const bad = { ...changed, scene: { ...changed.scene, backlight: 'yes' } };
    expect(parseState(JSON.stringify(bad), initialState)!.scene).toEqual(initialState.scene);
  });
});

describe('parseState: camera panel', () => {
  it('fills in the control view and program shift missing from older states', () => {
    const old = JSON.parse(JSON.stringify(changed));
    delete old.ui.controlView;
    delete old.camera.programShift;
    const s = parseState(JSON.stringify(old), initialState)!;
    expect(s.ui.controlView).toBe(initialState.ui.controlView);
    expect(s.camera.programShift).toBe(0);
  });

  it('fills in the film dial missing from older states with the loaded film', () => {
    const old = JSON.parse(JSON.stringify({ ...changed, camera: { ...changed.camera, iso: 400 } }));
    delete old.camera.filmDialIso;
    expect(parseState(JSON.stringify(old), initialState)!.camera.filmDialIso).toBe(400);
    const bad = { ...changed, camera: { ...changed.camera, filmDialIso: -1 } };
    expect(parseState(JSON.stringify(bad), initialState)!.camera).toEqual(initialState.camera);
  });

  it('rejects an unknown control view or a broken program shift', () => {
    const badView = { ...changed, ui: { ...changed.ui, controlView: 'knobs' } };
    expect(parseState(JSON.stringify(badView), initialState)!.ui).toEqual(initialState.ui);
    const badShift = { ...changed, camera: { ...changed.camera, programShift: 1.5 } };
    expect(parseState(JSON.stringify(badShift), initialState)!.camera).toEqual(initialState.camera);
  });
});

describe('parseState: loupe', () => {
  it('keeps the loupe, fills it in for older states and rejects a wrong one', () => {
    expect(parseState(JSON.stringify(changed), initialState)!.ui.loupe).toBe(true);
    const old = JSON.parse(JSON.stringify(changed));
    delete old.ui.loupe;
    expect(parseState(JSON.stringify(old), initialState)!.ui.loupe).toBe(false);
    const bad = { ...changed, ui: { ...changed.ui, loupe: 'yes' } };
    expect(parseState(JSON.stringify(bad), initialState)!.ui).toEqual(initialState.ui);
  });
});
