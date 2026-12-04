import { describe, expect, it } from 'vitest';
import { CAMERA_LENSES, LENS_ORDER } from '../src/data/cameraLenses';
import { LIGHT_PRESETS } from '../src/data/lightPresets';
import { SCANNERS } from '../src/data/scanners';
import { EQUIVALENT_FOCAL_STEPS_MM, SENSORS } from '../src/data/sensors';
import { applyPartial, publicState, type PatchResult } from '../src/embed/applyPartial';
import * as P from '../src/embed/protocol';
import { publicDerived } from '../src/embed/publicDerived';
import { derive } from '../src/model/derive';
import { FILM_ISOS } from '../src/model/film';
import { MOTIONS } from '../src/model/motion';
import { MAX_DIGITAL_ZOOM, MAX_DISTANCE_M, MIN_DISTANCE_M } from '../src/model/optics';
import { APERTURES, ISOS, SHUTTER_SPEEDS_S } from '../src/model/stops';
import { applySimple } from '../src/state/actions';
import { initialState, type AppState } from '../src/state/store';

const full: AppState = { ...initialState, ui: { ...initialState.ui, simple: false } };
const ok = (r: PatchResult) => {
  if ('error' in r) throw new Error(`unexpected error ${JSON.stringify(r.error)}`);
  return r.state;
};
const pd = (s: AppState) => publicDerived(derive(s.camera, s.scene));

describe('protocol constants match the model', () => {
  it('id lists', () => {
    expect([...P.SENSOR_IDS].sort()).toEqual(Object.keys(SENSORS).sort());
    expect([...P.PHONE_SENSOR_IDS].sort()).toEqual(Object.values(SENSORS).filter((s) => s.phoneCameras).map((s) => s.id).sort());
    expect([...P.FILM_SENSOR_IDS].sort()).toEqual(Object.values(SENSORS).filter((s) => s.isFilm).map((s) => s.id).sort());
    expect(P.LENS_IDS).toEqual(LENS_ORDER);
    expect([...P.LENS_IDS].sort()).toEqual(Object.keys(CAMERA_LENSES).sort());
    expect([...P.SCANNER_IDS].sort()).toEqual(Object.keys(SCANNERS).sort());
    expect(P.MOTIONS).toEqual(MOTIONS);
    expect(P.LIGHT_PRESET_IDS).toEqual(LIGHT_PRESETS.map((p) => p.id));
    expect(P.ELEMENT_IDS).toEqual(initialState.scene.elements.map((e) => e.id));
  });
  it('value lists and ranges', () => {
    expect(P.APERTURES).toEqual(APERTURES);
    expect(P.SHUTTER_SPEEDS_S).toEqual(SHUTTER_SPEEDS_S);
    expect(P.ISOS).toEqual(ISOS);
    expect(P.FILM_ISOS).toEqual(FILM_ISOS);
    expect(P.EQUIVALENT_FOCAL_STEPS_MM).toEqual(EQUIVALENT_FOCAL_STEPS_MM);
    expect(P.DISTANCE_RANGE_M).toEqual({ min: MIN_DISTANCE_M, max: MAX_DISTANCE_M });
    expect(P.DIGITAL_ZOOM_RANGE.max).toBe(MAX_DIGITAL_ZOOM);
  });
});

describe('applyPartial', () => {
  it('applies a valid patch and snaps values', () => {
    const s = ok(applyPartial(full, { camera: { mode: 'M', aperture: 5.5, shutterS: 0.004, iso: 850 } }));
    expect(s.camera.mode).toBe('M');
    expect(s.camera.aperture).toBe(5.6);
    expect(s.camera.shutterS).toBe(1 / 250);
    expect(s.camera.iso).toBe(800);
  });

  it('does not touch the input state', () => {
    const before = JSON.stringify(full);
    applyPartial(full, { camera: { aperture: 8 }, scene: { backlight: true } });
    expect(JSON.stringify(full)).toBe(before);
  });

  it('rejects unknown and invalid fields, naming them, and changes nothing', () => {
    expect(applyPartial(full, { camera: { aperture: -1 } })).toEqual({ error: { reason: 'field', field: 'camera.aperture' } });
    expect(applyPartial(full, { camera: { foo: 1 } })).toEqual({ error: { reason: 'field', field: 'camera.foo' } });
    expect(applyPartial(full, { camera: { sensorId: 'nikonF3' } })).toEqual({ error: { reason: 'field', field: 'camera.sensorId' } });
    expect(applyPartial(full, { lens: {} })).toEqual({ error: { reason: 'field', field: 'lens' } });
    expect(applyPartial(full, { scene: { lightPresetId: 'moon' } })).toEqual({ error: { reason: 'field', field: 'scene.lightPresetId' } });
    expect(applyPartial(full, 'x')).toEqual({ error: { reason: 'field', field: undefined } });
  });

  it('rejects unknown element ids and background motion', () => {
    expect(applyPartial(full, { scene: { elements: [{ id: 'dog', distanceM: 2 }] } })).toEqual({
      error: { reason: 'field', field: 'scene.elements.id' },
    });
    expect(applyPartial(full, { scene: { elements: [{ id: 'background', motion: 'run' }] } })).toEqual({
      error: { reason: 'field', field: 'scene.elements.background.motion' },
    });
  });

  it('a mode overrules its automatic fields; the effective values show what happened', () => {
    const s = ok(applyPartial(full, { camera: { mode: 'Av', aperture: 8, shutterS: 30 } }));
    expect(s.camera.shutterS).toBe(30); // stored, but not used
    const d = pd(s);
    expect(d.effective.aperture).toBe(8);
    expect(d.effective.shutterS).not.toBe(30);
    expect(d.effective.auto).toContain('shutterS');
  });

  it('a lens switch keeps the angle of view and the focal length snaps to what the lens allows', () => {
    const tele = ok(applyPartial(full, { camera: { lensId: 'pro70_200', equivalentFocalMm: 135 } }));
    expect(pd(tele).framing.equivalentFocalMm).toBeCloseTo(135);
    const prime = ok(applyPartial(tele, { camera: { lensId: 'prime135' } }));
    expect(pd(prime).framing.equivalentFocalMm).toBeCloseTo(135);
    const odd = ok(applyPartial(prime, { camera: { equivalentFocalMm: 120 } }));
    expect(pd(odd).framing.equivalentFocalMm).toBeCloseTo(135); // a prime has one focal length
  });

  it('accepts the former lens types: the lens of that type that fits the focal length', () => {
    const lens = (camera: object) => ok(applyPartial(full, { camera })).camera.lensId;
    expect(lens({ lensId: 'prime', equivalentFocalMm: 85 })).toBe('prime85');
    expect(lens({ lensId: 'prime' })).toBe('prime50'); // keeps the angle of view
    expect(lens({ lensId: 'kit', equivalentFocalMm: 200 })).toBe('tele70_300');
    expect(lens({ lensId: 'fastZoom', equivalentFocalMm: 300 })).toBe('theoretical');
    expect(applyPartial(full, { camera: { lensId: 'macro' } })).toEqual({ error: { reason: 'field', field: 'camera.lensId' } });
  });

  it('a body switch keeps the angle of view', () => {
    const s = ok(applyPartial(full, { camera: { equivalentFocalMm: 50 } }));
    const apsc = ok(applyPartial(s, { camera: { sensorId: 'apsc' } }));
    expect(pd(apsc).framing.equivalentFocalMm).toBeCloseTo(50);
    expect(apsc.camera.focalLengthMm).toBeLessThan(50);
  });

  it('film: iso loads a film speed and sets the dial to match', () => {
    const s = ok(applyPartial(full, { camera: { sensorId: 'film35', iso: 300 } }));
    expect(s.camera.iso).toBe(400);
    expect(s.camera.filmDialIso).toBe(400);
    const wrongDial = ok(applyPartial(s, { camera: { iso: 400, filmDialIso: 100 } }));
    expect(wrongDial.camera.filmDialIso).toBe(100);
    expect(pd(wrongDial).film!.mismatchStops).not.toBe(0);
  });

  it('sets and clears the autofocus target', () => {
    const s = ok(applyPartial(full, { camera: { afTarget: 'person2' } }));
    expect(s.camera.afTarget).toBe('person2');
    expect(pd(s).subject!.id).toBe('person2');
    const off = ok(applyPartial(s, { camera: { afTarget: null } }));
    expect(off.camera.afTarget).toBeNull();
    expect(off.camera.focusDistanceM).toBeCloseTo(6); // keeps where it was focused
  });

  it('scene patches by element id', () => {
    const s = ok(
      applyPartial(full, {
        scene: { lightPresetId: 'dusk', backlight: true, elements: [{ id: 'person2', distanceM: 10, visible: false, motion: 'run' }] },
      }),
    );
    expect(s.scene.lightPresetId).toBe('dusk');
    expect(s.scene.backlight).toBe(true);
    expect(s.scene.elements.find((e) => e.id === 'person2')).toEqual({ id: 'person2', distanceM: 10, visible: false, motion: 'run' });
  });

  it('simplified mode: hidden controls need ui.simple false', () => {
    const simple = applySimple(full);
    // What a user can change there: focus line, dragging people, the light stepper.
    const dragged = ok(
      applyPartial(simple, { camera: { focusDistanceM: 5 }, scene: { lightPresetId: 'dusk', elements: [{ id: 'background', distanceM: 80 }] } }),
    );
    expect(dragged.camera.focusDistanceM).toBe(5);
    expect(dragged.scene.lightPresetId).toBe('dusk');
    expect(applyPartial(simple, { scene: { elements: [{ id: 'person2', visible: true }] } })).toEqual({
      error: { reason: 'simple', field: 'scene.elements.person2.visible' },
    });
    expect(applyPartial(simple, { camera: { iso: 800 } })).toEqual({ error: { reason: 'simple', field: 'camera.iso' } });
    expect(applyPartial(simple, { scene: { backlight: true } })).toEqual({ error: { reason: 'simple', field: 'scene.backlight' } });
    expect(ok(applyPartial(simple, { camera: { aperture: 4 } })).camera.aperture).toBe(4);
    const left = ok(applyPartial(simple, { ui: { simple: false }, camera: { iso: 800, autoIso: false } }));
    expect(left.ui.simple).toBe(false);
    expect(left.camera.iso).toBe(800);
  });

  it('the loupe: settable in simplified mode, read back, validated', () => {
    const simple = applySimple(full);
    const on = ok(applyPartial(simple, { ui: { loupe: true } }));
    expect(on.ui.loupe).toBe(true);
    expect(publicState(on).ui.loupe).toBe(true);
    expect(ok(applyPartial(on, { ui: { loupe: false } })).ui.loupe).toBe(false);
    expect(applyPartial(simple, { ui: { loupe: 'yes' } })).toEqual({ error: { reason: 'field', field: 'ui.loupe' } });
  });

  it('entering simplified mode applies its setup, then the visible values', () => {
    const s = ok(applyPartial(full, { ui: { simple: true }, camera: { aperture: 2.8 } }));
    expect(s.ui.simple).toBe(true);
    expect(s.camera.mode).toBe('Av');
    expect(s.camera.aperture).toBe(2.8);
  });

  it('the public state round-trips through set', () => {
    const s = ok(applyPartial(full, { camera: { mode: 'M', aperture: 4, sensorId: 'apsc' }, scene: { backlight: true } }));
    const again = ok(applyPartial(full, publicState(s)));
    expect(publicState(again)).toEqual(publicState(s));
  });
});

describe('publicDerived', () => {
  const keysDeep = (o: unknown, prefix = ''): string[] =>
    o && typeof o === 'object' && !Array.isArray(o)
      ? Object.entries(o).flatMap(([k, v]) => [`${prefix}${k}`, ...keysDeep(v, `${prefix}${k}.`)])
      : [];

  it('is plain JSON (no Infinity, functions or Sets)', () => {
    for (const s of [full, ok(applyPartial(full, { camera: { mode: 'M', flashOn: true, focusDistanceM: 1000 } }))]) {
      const d = pd(s);
      expect(JSON.parse(JSON.stringify(d))).toEqual(d);
    }
  });

  it('maps Infinity to null', () => {
    const s = ok(applyPartial(full, { camera: { focusDistanceM: 1000, aperture: 16 } }));
    expect(pd(s).dof.farM).toBeNull();
  });

  it('per-element sharpness: only what is in focus and still is sharp', () => {
    const s = ok(
      applyPartial(full, {
        camera: { mode: 'M', aperture: 1.4, lensId: 'prime85', equivalentFocalMm: 85, shutterS: 1 / 250, focusDistanceM: 3 },
        scene: { elements: [{ id: 'person2', motion: 'run' }] },
      }),
    );
    const d = pd(s);
    const byId = Object.fromEntries(d.elements.map((e) => [e.id, e]));
    expect(byId.person1.sharp).toBe(true);
    expect(byId.background.sharp).toBe(false);
    expect(byId.background.focusBlur).toBeGreaterThan(1);
    expect(byId.person2.movementBlur).toBeGreaterThan(1);
    expect(byId.person2.label).toBe('Person 2');
    expect(d.subject!.id).toBe('person1');
    expect(d.subject!.movementCls).toBe('sharp');
  });

  it('key set is part of the API (adding keys: update this list; renaming needs v: 2)', () => {
    expect(keysDeep(pd(full))).toMatchInlineSnapshot(`
      [
        "effective",
        "effective.aperture",
        "effective.shutterS",
        "effective.iso",
        "effective.focusDistanceM",
        "effective.flashOn",
        "effective.auto",
        "exposure",
        "exposure.subjectStops",
        "exposure.cls",
        "exposure.meterStops",
        "exposure.ambientStops",
        "exposure.sceneEv100",
        "film",
        "subject",
        "subject.id",
        "subject.label",
        "subject.visible",
        "subject.distanceM",
        "subject.focusBlur",
        "subject.movementBlur",
        "subject.movementCls",
        "subject.flashShare",
        "subject.sharp",
        "subject.relativeSpeedMs",
        "elements",
        "dof",
        "dof.nearM",
        "dof.farM",
        "dof.totalM",
        "hyperfocalM",
        "shake",
        "shake.limitS",
        "shake.limitIsS",
        "shake.cls",
        "shake.blurFactor",
        "noise",
        "noise.cls",
        "noise.equivalentIso",
        "resolution",
        "resolution.effectiveMp",
        "resolution.nominalMp",
        "resolution.bottleneck",
        "resolution.mainLoss",
        "outputSize",
        "outputSize.results",
        "outputSize.close",
        "outputSize.close.id",
        "outputSize.close.verdict",
        "outputSize.normal",
        "dynamicRange",
        "dynamicRange.clipped",
        "dynamicRange.crushed",
        "flash",
        "framing",
        "framing.equivalentFocalMm",
        "framing.angleOfViewDeg",
        "framing.digitalZoom",
        "framing.cropFactor",
        "framing.equivalentAperture",
        "framing.minDistanceM",
      ]
    `);
  });
});

describe('locks', () => {
  it('validates, applies and replaces the locked set', async () => {
    const { applyLocks, invalidLock, isLocked } = await import('../src/embed/locks');
    expect(invalidLock(undefined)).toBeNull();
    expect(invalidLock(['mode'])).toBeNull();
    expect(invalidLock('mode')).toEqual({ reason: 'field', field: 'lock' });
    expect(invalidLock(['mode', 'iso'])).toEqual({ reason: 'lock', field: 'iso' });
    applyLocks(['mode']);
    expect(isLocked('mode')).toBe(true);
    applyLocks(undefined);
    expect(isLocked('mode')).toBe(false);
  });
});

describe('mountEmbed robustness', () => {
  it('a throwing view still gets a reply, and later user changes still go out', async () => {
    const { vi } = await import('vitest');
    const { mountEmbed, STATE_DEBOUNCE_MS } = await import('../src/embed/embed');
    const { createStore } = await import('../src/state/store');
    const { setCamera } = await import('../src/state/actions');
    vi.useFakeTimers();
    try {
      const store = createStore(full);
      let broken = false;
      const other: number[] = [];
      store.subscribe(() => {
        if (broken) throw new Error('render broke');
      });
      store.subscribe((s) => other.push(s.camera.aperture));
      const sent: { type: string; reason?: string; message?: string; id?: unknown }[] = [];
      const win = new EventTarget() as unknown as Window;
      const parent = {} as MessageEventSource;
      const err = vi.spyOn(console, 'error').mockImplementation(() => {});
      mountEmbed({
        store, root: { querySelectorAll: () => [] } as unknown as ParentNode,
        content: { getBoundingClientRect: () => ({ height: 100 }) } as HTMLElement,
        version: 't', send: (m) => sent.push(m as never), parent, win,
      });
      const post = (data: object) => win.dispatchEvent(Object.assign(new Event('message'), { data: { v: 1, ...data }, source: parent, origin: 'https://x' }));

      broken = true;
      post({ type: 'fotosim:set', id: 7, camera: { aperture: 8 } });
      expect(sent[sent.length - 1]).toMatchObject({ type: 'fotosim:error', reason: 'internal', message: 'render broke', id: 7 });
      expect(other[other.length - 1]).toBe(8); // the other views still ran
      expect(err).toHaveBeenCalled();

      broken = false;
      setCamera(store, { aperture: 11 }); // a user change
      vi.advanceTimersByTime(STATE_DEBOUNCE_MS + 10);
      expect(sent[sent.length - 1]).toMatchObject({ type: 'fotosim:state' });
      err.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('mountEmbed config', () => {
  it('reports the config in force in every reply; each config replaces the last', async () => {
    const { mountEmbed } = await import('../src/embed/embed');
    const { createStore } = await import('../src/state/store');
    const { isLocked } = await import('../src/embed/locks');
    const { vi } = await import('vitest');
    vi.stubGlobal('document', { body: { classList: { toggle: () => {} } } });
    const sent: { type: string; config?: unknown; reason?: string }[] = [];
    const win = new EventTarget() as unknown as Window;
    const parent = {} as MessageEventSource;
    mountEmbed({
      store: createStore(full), root: { querySelectorAll: () => [] } as unknown as ParentNode,
      content: { getBoundingClientRect: () => ({ height: 100 }) } as HTMLElement,
      version: 't', send: (m) => sent.push(m as never), parent, win,
    });
    const post = (data: object) => win.dispatchEvent(Object.assign(new Event('message'), { data: { v: 1, ...data }, source: parent, origin: 'https://x' }));
    const last = () => sent.filter((m) => m.type !== 'fotosim:size').pop()!;

    post({ type: 'fotosim:get' });
    expect(last()).toMatchObject({ type: 'fotosim:state', config: {} });
    const cfg = { show: { parts: ['image', 'controls'], controls: ['aperture'] }, lock: ['mode'] };
    post({ type: 'fotosim:config', ...cfg });
    expect(last()).toMatchObject({ type: 'fotosim:ack', config: cfg });
    expect(isLocked('mode')).toBe(true);
    post({ type: 'fotosim:config', show: { parts: ['nope'] } });
    expect(last()).toMatchObject({ type: 'fotosim:error', reason: 'part' });
    post({ type: 'fotosim:get' });
    expect(last().config).toEqual(cfg); // a rejected config changes nothing
    post({ type: 'fotosim:config' });
    expect(last()).toMatchObject({ type: 'fotosim:ack', config: {} });
    expect(isLocked('mode')).toBe(false);

    const { autoWaveOn } = await import('../src/ui/sim/waveRequest');
    post({ type: 'fotosim:config', lock: ['positions'] });
    expect(isLocked('positions')).toBe(true);
    expect(isLocked('mode')).toBe(false);
    post({ type: 'fotosim:config', autoWave: false });
    expect(last()).toMatchObject({ type: 'fotosim:ack', config: { autoWave: false } });
    expect(autoWaveOn()).toBe(false);
    post({ type: 'fotosim:config', autoWave: 'no' });
    expect(last()).toMatchObject({ type: 'fotosim:error', reason: 'field', field: 'autoWave' });
    expect(autoWaveOn()).toBe(false); // a rejected config changes nothing
    post({ type: 'fotosim:config' });
    expect(autoWaveOn()).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe('mountEmbed wave', () => {
  it('asks the camera image for a wave; bad person → field, nobody → wave', async () => {
    const { mountEmbed } = await import('../src/embed/embed');
    const { createStore } = await import('../src/state/store');
    const { onWaveRequest } = await import('../src/ui/sim/waveRequest');
    const sent: { type: string; reason?: string; field?: string; message?: string }[] = [];
    const win = new EventTarget() as unknown as Window;
    const parent = {} as MessageEventSource;
    mountEmbed({
      store: createStore(full), root: { querySelectorAll: () => [] } as unknown as ParentNode,
      content: { getBoundingClientRect: () => ({ height: 100 }) } as HTMLElement,
      version: 't', send: (m) => sent.push(m as never), parent, win,
    });
    const post = (data: object) => win.dispatchEvent(Object.assign(new Event('message'), { data: { v: 1, ...data }, source: parent, origin: 'https://x' }));
    const last = () => sent.filter((m) => m.type !== 'fotosim:size').pop()!;

    post({ type: 'fotosim:wave', person: 'background' });
    expect(last()).toMatchObject({ type: 'fotosim:error', reason: 'field', field: 'person' });
    post({ type: 'fotosim:wave', hand: 'left' });
    expect(last()).toMatchObject({ type: 'fotosim:error', reason: 'field', field: 'hand' });
    const asked: unknown[] = [];
    onWaveRequest((person) => (asked.push(person), person === 'person2' ? { error: 'nobody' } : { person: person ?? 'person1' }));
    post({ type: 'fotosim:wave' });
    expect(last()).toMatchObject({ type: 'fotosim:ack' });
    post({ type: 'fotosim:wave', person: 'person2' });
    expect(last()).toMatchObject({ type: 'fotosim:error', reason: 'wave', message: 'nobody' });
    expect(asked).toEqual([undefined, 'person2']);
  });
});
