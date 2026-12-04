// The one way the embed API changes state: validate a patch (untrusted, from another page) and
// run it through the same actions the UI uses, on a scratch store. Pure: state in, state out.

import { CAMERA_LENSES, LEGACY_LENSES } from '../data/cameraLenses';
import { LIGHT_PRESETS } from '../data/lightPresets';
import { SCANNERS } from '../data/scanners';
import { SENSORS } from '../data/sensors';
import { nearestFilmIso } from '../model/film';
import { activeSensor, snapFocal } from '../model/focal';
import { resolveLensId } from '../model/lens';
import { CAMERA_MOTIONS, MOTIONS } from '../model/motion';
import { cropFactor, MAX_DIGITAL_ZOOM, MAX_DISTANCE_M } from '../model/optics';
import { APERTURES, ISOS, nearest, SHUTTER_SPEEDS_S } from '../model/stops';
import type { CameraMotion, CameraSettings, ElementId, Mode, Motion } from '../model/types';
import {
  setAutofocus,
  setBacklight,
  setCamera,
  setControlView,
  setElementDistance,
  setElementMotion,
  setElementVisible,
  setLight,
  setLogScale,
  setLoupe,
  setMode,
  setShowDetails,
  setSimple,
} from '../state/actions';
import { createStore, type AppState, type ControlView } from '../state/store';
import { SIMPLE_MODE_FIELDS, type ErrorReason, type State } from './protocol';

export interface PatchError {
  reason: ErrorReason;
  field?: string;
}
export type PatchResult = { state: AppState } | { error: PatchError };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPos = (v: unknown): v is number => isNum(v) && v > 0;
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const has = (o: object, k: unknown) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

const MODES: Mode[] = ['auto', 'P', 'Av', 'Tv', 'M'];
const CONTROL_VIEWS: ControlView[] = ['camera', 'sliders'];
const ELEMENT_IDS: ElementId[] = ['person1', 'person2', 'background'];

/** Type/range check per camera field. */
const CAMERA_FIELDS: Record<keyof CameraSettings | 'equivalentFocalMm', (v: unknown) => boolean> = {
  sensorId: (v) => has(SENSORS, v),
  lensId: (v) => has(CAMERA_LENSES, v) || has(LEGACY_LENSES, v),
  focalLengthMm: isPos,
  equivalentFocalMm: isPos,
  aperture: isPos,
  shutterS: isPos,
  iso: isPos,
  autoIso: isBool,
  filmDialIso: isPos,
  mode: (v) => MODES.includes(v as Mode),
  flashOn: isBool,
  stabilized: isBool,
  motion: (v) => CAMERA_MOTIONS.includes(v as CameraMotion),
  focusDistanceM: isPos,
  afTarget: (v) => v === null || ELEMENT_IDS.includes(v as ElementId),
  digitalZoom: (v) => isNum(v) && v >= 1 && v <= MAX_DIGITAL_ZOOM,
  scanner: (v) => has(SCANNERS, v),
  programShift: (v) => Number.isInteger(v) && Math.abs(v as number) <= 60,
};

const UI_FIELDS: Record<keyof State['ui'], (v: unknown) => boolean> = {
  simple: isBool,
  controlView: (v) => CONTROL_VIEWS.includes(v as ControlView),
  logScale: isBool,
  showDetails: isBool,
  loupe: isBool,
};

const inSimple = (list: readonly string[], k: string) => list.includes(k);

const err = (reason: ErrorReason, field?: string): { error: PatchError } => ({ error: { reason, field } });

/** Checks shape, types and ranges; returns the first problem or null. */
function validate(patch: Obj, simple: boolean): PatchError | null {
  for (const k of Object.keys(patch)) if (!['camera', 'scene', 'ui'].includes(k)) return { reason: 'field', field: k };

  const ui = patch.ui;
  if (ui !== undefined) {
    if (!isObj(ui)) return { reason: 'field', field: 'ui' };
    for (const [k, v] of Object.entries(ui)) {
      if (!has(UI_FIELDS, k) || !UI_FIELDS[k as keyof State['ui']](v)) return { reason: 'field', field: `ui.${k}` };
    }
  }

  const cam = patch.camera;
  if (cam !== undefined) {
    if (!isObj(cam)) return { reason: 'field', field: 'camera' };
    for (const [k, v] of Object.entries(cam)) {
      if (!has(CAMERA_FIELDS, k) || !CAMERA_FIELDS[k as keyof typeof CAMERA_FIELDS](v)) {
        return { reason: 'field', field: `camera.${k}` };
      }
    }
    if (cam.focalLengthMm !== undefined && cam.equivalentFocalMm !== undefined) {
      return { reason: 'field', field: 'camera.equivalentFocalMm' };
    }
    if (simple) {
      const hidden = Object.keys(cam).find((k) => !inSimple(SIMPLE_MODE_FIELDS.camera, k));
      if (hidden) return { reason: 'simple', field: `camera.${hidden}` };
    }
  }

  const scene = patch.scene;
  if (scene !== undefined) {
    if (!isObj(scene)) return { reason: 'field', field: 'scene' };
    for (const [k, v] of Object.entries(scene)) {
      if (k === 'lightPresetId') {
        if (!LIGHT_PRESETS.some((p) => p.id === v)) return { reason: 'field', field: 'scene.lightPresetId' };
      } else if (k === 'backlight') {
        if (!isBool(v)) return { reason: 'field', field: 'scene.backlight' };
      } else if (k === 'elements') {
        if (!Array.isArray(v)) return { reason: 'field', field: 'scene.elements' };
        for (const e of v as unknown[]) {
          if (!isObj(e) || !ELEMENT_IDS.includes(e.id as ElementId)) return { reason: 'field', field: 'scene.elements.id' };
          const at = `scene.elements.${e.id as string}`;
          for (const [ek, ev] of Object.entries(e)) {
            const ok =
              ek === 'id' ||
              (ek === 'distanceM' && isPos(ev)) ||
              (ek === 'visible' && isBool(ev)) ||
              // The background never moves ('frozen' is accepted so a reported state can be sent back).
              (ek === 'motion' && (e.id === 'background' ? ev === 'frozen' : MOTIONS.includes(ev as Motion)));
            if (!ok) return { reason: 'field', field: `${at}.${ek}` };
          }
        }
      } else return { reason: 'field', field: `scene.${k}` };
    }
    if (simple) {
      const hidden = Object.keys(scene).find((k) => k !== 'elements' && !inSimple(SIMPLE_MODE_FIELDS.scene, k));
      if (hidden) return { reason: 'simple', field: `scene.${hidden}` };
      for (const e of (scene.elements ?? []) as Obj[]) {
        const k = Object.keys(e).find((ek) => ek !== 'id' && !inSimple(SIMPLE_MODE_FIELDS.sceneElement, ek));
        if (k) return { reason: 'simple', field: `scene.elements.${e.id as string}.${k}` };
      }
    }
  }
  return null;
}

export function applyPartial(state: AppState, rawPatch: unknown): PatchResult {
  if (!isObj(rawPatch)) return err('field');
  const ui = (rawPatch.ui ?? {}) as Partial<State['ui']>;
  const simple = ui.simple ?? state.ui.simple;
  const problem = validate(rawPatch, simple);
  if (problem) return { error: problem };

  const store = createStore(state);
  if (ui.simple !== undefined && ui.simple !== state.ui.simple) setSimple(store, ui.simple);
  if (ui.controlView !== undefined) setControlView(store, ui.controlView);
  if (ui.logScale !== undefined) setLogScale(store, ui.logScale);
  if (ui.showDetails !== undefined) setShowDetails(store, ui.showDetails);
  if (ui.loupe !== undefined) setLoupe(store, ui.loupe);

  const cam = (rawPatch.camera ?? {}) as Partial<CameraSettings> & { equivalentFocalMm?: number };
  const { mode, sensorId, lensId, focalLengthMm, equivalentFocalMm, afTarget, ...rest } = cam;

  // Mode first: switching carries over what the camera uses now; explicit values below win.
  if (mode !== undefined) setMode(store, mode);

  // Body, lens and focal length together, as the UI does: a new body or lens keeps the angle of view.
  const before = store.get().camera;
  const nextSensor = SENSORS[sensorId ?? before.sensorId];
  let eq: number | undefined = equivalentFocalMm;
  if (focalLengthMm !== undefined) eq = focalLengthMm * cropFactor(activeSensor(nextSensor, focalLengthMm));
  else if (eq === undefined && (sensorId !== undefined || lensId !== undefined)) eq = store.derived().equivalentFocalMm;
  const body: Partial<CameraSettings> = {};
  if (sensorId !== undefined) body.sensorId = sensorId;
  if (lensId !== undefined) body.lensId = resolveLensId(lensId, eq!)!;
  if (eq !== undefined) body.focalLengthMm = snapFocal(nextSensor, body.lensId ?? before.lensId, eq);
  if (Object.keys(body).length) setCamera(store, body);

  // Everything else snaps to the values a camera offers.
  const film = !!SENSORS[store.get().camera.sensorId].isFilm;
  const p: Partial<CameraSettings> = { ...rest };
  if (p.aperture !== undefined) p.aperture = nearest(APERTURES, p.aperture);
  if (p.shutterS !== undefined) p.shutterS = nearest(SHUTTER_SPEEDS_S, p.shutterS);
  if (p.filmDialIso !== undefined) p.filmDialIso = nearest(ISOS, p.filmDialIso);
  if (p.iso !== undefined) {
    p.iso = film ? nearestFilmIso(p.iso) : nearest(ISOS, p.iso);
    // Loading a film sets the dial to match, as the photographer would.
    if (film && p.filmDialIso === undefined) p.filmDialIso = p.iso;
  }
  if (p.focusDistanceM !== undefined) p.focusDistanceM = Math.min(MAX_DISTANCE_M, p.focusDistanceM);
  if (Object.keys(p).length) setCamera(store, p);

  const scene = (rawPatch.scene ?? {}) as { lightPresetId?: string; backlight?: boolean; elements?: Obj[] };
  if (scene.lightPresetId !== undefined) setLight(store, scene.lightPresetId);
  if (scene.backlight !== undefined) setBacklight(store, scene.backlight);
  for (const e of scene.elements ?? []) {
    const id = e.id as ElementId;
    if (e.motion !== undefined && id !== 'background') setElementMotion(store, id, e.motion as Motion);
    if (e.distanceM !== undefined) setElementDistance(store, id, e.distanceM as number);
    if (e.visible !== undefined) setElementVisible(store, id, e.visible as boolean);
  }

  // Last, so tracking starts from the final scene (and switching it off keeps the focus).
  if (afTarget !== undefined) setAutofocus(store, afTarget);

  return { state: store.get() };
}

/** The state as the protocol shows it. */
export function publicState(s: AppState): State {
  return {
    camera: { ...s.camera },
    scene: {
      lightPresetId: s.scene.lightPresetId as State['scene']['lightPresetId'],
      backlight: s.scene.backlight,
      elements: s.scene.elements.map((e) => ({ ...e })),
    },
    ui: { simple: s.ui.simple, controlView: s.ui.controlView, logScale: s.ui.logScale, showDetails: s.ui.showDetails, loupe: s.ui.loupe },
  };
}
