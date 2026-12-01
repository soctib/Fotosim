import { SENSORS } from '../data/sensors';
import type { Texts } from '../data/texts.de';
import { derive, type Derived } from '../model/derive';
import { focalOptions } from '../model/focal';
import type { CameraSettings, Scene } from '../model/types';

export type InfoKey = keyof Texts['info'];
export type ControlView = 'camera' | 'sliders';

export interface AppState {
  camera: CameraSettings;
  scene: Scene;
  /** UI-only state. */
  ui: {
    logScale: boolean;
    /** Show the blur curve, threshold line and y axis (off = just DOF band, focus and figures). */
    showDetails: boolean;
    /** Key into texts.info for the infobox (last clicked element). */
    infoKey: InfoKey;
    /** Simplified mode: fixed beginner setup, only aperture, shutter (as indicator) and focal length shown. */
    simple: boolean;
    /** Controls column: the camera seen from above ('camera') or the sliders ('sliders'). */
    controlView: ControlView;
    /** Camera image: show blur, pixels and grain magnified (see model/loupe.ts). */
    loupe: boolean;
  };
}

export const initialState: AppState = {
  camera: {
    sensorId: 'apsc',
    lensId: 'kit',
    // Start on a slider step (≙ 50 mm KB) so the control and the physics agree.
    focalLengthMm: focalOptions(SENSORS.apsc).find((o) => o.equivalentMm === 50)!.realMm,
    aperture: 4.5, // widest the default kit zoom offers at 50 mm KB
    shutterS: 1 / 125,
    iso: 100,
    autoIso: true,
    filmDialIso: 100,
    mode: 'Av',
    flashOn: false,
    stabilized: true,
    motion: 'still',
    focusDistanceM: 3,
    afTarget: null,
    digitalZoom: 1,
    scanner: 'lab',
    programShift: 0,
  },
  scene: {
    lightPresetId: 'cloudy',
    backlight: false,
    elements: [
      { id: 'person1', distanceM: 3, visible: true, motion: 'still' },
      { id: 'person2', distanceM: 6, visible: true, motion: 'still' },
      { id: 'background', distanceM: 50, visible: true, motion: 'frozen' },
    ],
  },
  ui: { logScale: true, showDetails: false, infoKey: 'graph', simple: false, controlView: 'camera', loupe: false },
};

type Listener = (state: AppState, derived: Derived) => void;

/** Minimal store: one state object, derived values recomputed on every update. */
export function createStore(init: AppState = initialState) {
  let state = init;
  let derived = derive(state.camera, state.scene);
  const listeners = new Set<Listener>();

  return {
    get: () => state,
    derived: () => derived,
    update(fn: (s: AppState) => AppState) {
      state = fn(state);
      derived = derive(state.camera, state.scene);
      // Every listener runs even if one throws (one broken view mustn't freeze the others); the first error is rethrown.
      let failed: { error: unknown } | undefined;
      for (const l of listeners) {
        try {
          l(state, derived);
        } catch (error) {
          failed ??= { error };
        }
      }
      if (failed) throw failed.error;
    },
    subscribe(l: Listener) {
      listeners.add(l);
      l(state, derived);
      return () => listeners.delete(l);
    },
  };
}

export type Store = ReturnType<typeof createStore>;
