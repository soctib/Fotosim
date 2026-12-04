// Keeps the app state across reloads (localStorage). Saved data is untrusted: it may come from
// an older version with other sensors, lenses or fields, so each section is validated on load
// and falls back to the defaults when anything in it doesn't fit.

import { LIGHT_PRESETS } from '../data/lightPresets';
import { SCANNERS } from '../data/scanners';
import { SENSORS } from '../data/sensors';
import { de } from '../data/texts.de';
import { snapFocal } from '../model/focal';
import { resolveLensId } from '../model/lens';
import { CAMERA_MOTIONS, MOTIONS } from '../model/motion';
import { cropFactor } from '../model/optics';
import type { CameraMotion, CameraSettings, ElementId, Mode, Motion, Scene, SensorId } from '../model/types';
import type { AppState, ControlView, Store } from './store';

const KEY = 'fotosim.state.v1';

/**
 * Embedded in another page (embed API), Fotosim must not touch the shared localStorage: the
 * embedding page may live on the same origin as a normal Fotosim tab. Then everything here goes
 * to an in-memory store that's gone with the page.
 */
let memory: Storage | null = null;
export function useMemoryStorage(): void {
  const m = new Map<string, string>();
  memory = {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}
const storage = (): Storage => memory ?? localStorage;
const MODES: Mode[] = ['auto', 'P', 'Av', 'Tv', 'M'];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPos = (v: unknown): v is number => isNum(v) && v > 0;
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const isMotion = (v: unknown): v is Motion => MOTIONS.includes(v as Motion);
const isCameraMotion = (v: unknown): v is CameraMotion => CAMERA_MOTIONS.includes(v as CameraMotion);
const has = (o: object, k: unknown) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/** Fields added after the first saved version: a missing one takes its default, a wrong one invalidates. */
const optional = <T>(v: unknown, ok: (v: unknown) => v is T, fallback: T): T | null =>
  v === undefined ? fallback : ok(v) ? v : null;

function parseCamera(v: unknown, elementIds: ElementId[], defaults: CameraSettings): CameraSettings | null {
  if (!isObj(v)) return null;
  const motion = optional(v.motion, isCameraMotion, defaults.motion);
  const digitalZoom = optional(v.digitalZoom, (z): z is number => isNum(z) && z >= 1, defaults.digitalZoom);
  const scanner = optional(v.scanner, (x): x is CameraSettings['scanner'] => has(SCANNERS, x), defaults.scanner);
  const ok =
    has(SENSORS, v.sensorId) &&
    isPos(v.focalLengthMm) &&
    isPos(v.aperture) &&
    isPos(v.shutterS) &&
    isPos(v.iso) &&
    isBool(v.autoIso) &&
    MODES.includes(v.mode as Mode) &&
    isBool(v.flashOn) &&
    isBool(v.stabilized) &&
    isPos(v.focusDistanceM) &&
    (v.afTarget === null || elementIds.includes(v.afTarget as ElementId));
  // Older saves name a lens type.
  const savedEqMm = ok ? (v.focalLengthMm as number) * cropFactor(SENSORS[v.sensorId as SensorId]) : 0;
  const lensId = ok ? resolveLensId(v.lensId, savedEqMm) : null;
  // Older saves have no dial: it matches the loaded film.
  const filmDialIso = optional(v.filmDialIso, isPos, isPos(v.iso) ? v.iso : defaults.filmDialIso);
  const programShift = optional(v.programShift, (x): x is number => Number.isInteger(x) && Math.abs(x as number) <= 60, defaults.programShift);
  if (!ok || lensId === null || motion === null || digitalZoom === null || scanner === null || programShift === null || filmDialIso === null) return null;
  const { sensorId, focalLengthMm: savedMm, aperture, shutterS, iso, autoIso, mode, flashOn, stabilized, focusDistanceM, afTarget } =
    v as unknown as CameraSettings;
  // A focal length the lens doesn't have goes to the nearest one it has.
  const snappedMm = SENSORS[sensorId].phoneCameras ? savedMm : snapFocal(SENSORS[sensorId], lensId, savedEqMm);
  const focalLengthMm = Math.abs(snappedMm / savedMm - 1) < 1e-9 ? savedMm : snappedMm;
  return {
    sensorId, lensId, focalLengthMm, aperture, shutterS, iso, autoIso, mode, flashOn, stabilized, motion, focusDistanceM, afTarget,
    digitalZoom, scanner, programShift, filmDialIso,
  };
}

/** The elements must be exactly the default ones (same ids, same order). */
function parseScene(v: unknown, defaults: Scene): Scene | null {
  if (!isObj(v) || !LIGHT_PRESETS.some((p) => p.id === v.lightPresetId)) return null;
  const backlight = optional(v.backlight, isBool, defaults.backlight);
  if (backlight === null) return null;
  const els = v.elements;
  if (!Array.isArray(els) || els.length !== defaults.elements.length) return null;
  const elements = defaults.elements.map((d, i) => {
    const e: unknown = els[i];
    if (!isObj(e) || e.id !== d.id || !isPos(e.distanceM) || !isBool(e.visible)) return null;
    // The background never moves.
    const motion = d.id === 'background' ? d.motion : optional(e.motion, isMotion, d.motion);
    return motion === null ? null : { id: d.id, distanceM: e.distanceM, visible: e.visible, motion };
  });
  if (elements.some((e) => e === null)) return null;
  return { lightPresetId: v.lightPresetId as string, backlight, elements: elements as Scene['elements'] };
}

const CONTROL_VIEWS: ControlView[] = ['camera', 'sliders'];

function parseUi(v: unknown, defaults: AppState['ui']): AppState['ui'] | null {
  if (!isObj(v)) return null;
  const controlView = optional(v.controlView, (x): x is ControlView => CONTROL_VIEWS.includes(x as ControlView), defaults.controlView);
  const loupe = optional(v.loupe, isBool, defaults.loupe);
  const ok = isBool(v.logScale) && isBool(v.showDetails) && has(de.info, v.infoKey) && isBool(v.simple);
  if (!ok || controlView === null || loupe === null) return null;
  const { logScale, showDetails, infoKey, simple } = v as unknown as AppState['ui'];
  return { logScale, showDetails, infoKey, simple, controlView, loupe };
}

/**
 * Restore a saved state on top of `defaults`. Camera, scene and UI are validated separately;
 * an invalid section is replaced by its default. Returns null if there's nothing usable.
 */
export function parseState(json: string | null, defaults: AppState): AppState | null {
  if (!json) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isObj(raw)) return null;
  const scene = parseScene(raw.scene, defaults.scene);
  const camera = parseCamera(raw.camera, defaults.scene.elements.map((e) => e.id), defaults.camera);
  const ui = parseUi(raw.ui, defaults.ui);
  if (!scene && !camera && !ui) return null;
  // Camera and scene belong together (focus tracking, near limit): restore both or neither.
  const both = scene && camera;
  return {
    camera: both ? camera : defaults.camera,
    scene: both ? scene : defaults.scene,
    ui: ui ?? defaults.ui,
  };
}

export function loadState(defaults: AppState): AppState | null {
  try {
    return parseState(storage().getItem(KEY), defaults);
  } catch {
    return null; // storage blocked (private mode, file:// in some browsers)
  }
}

function write(state: AppState): void {
  try {
    storage().setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked – persistence is a convenience, ignore
  }
}

/**
 * Save on every change, debounced so dragging a slider doesn't write on each pointer move;
 * a pending save is flushed when the page is left (reload right after a change).
 */
export function persist(store: Store): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    write(store.get());
  };
  store.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(flush, 300);
  });
  window.addEventListener('pagehide', () => timer !== undefined && flush());
}

// Folded/unfolded panels (<details>) live in the DOM, not the store; they're kept separately.
const FOLDS_KEY = 'fotosim.folds.v1';

function readFolds(): Record<string, boolean> {
  try {
    const raw: unknown = JSON.parse(storage().getItem(FOLDS_KEY) ?? '{}');
    return isObj(raw) ? (Object.fromEntries(Object.entries(raw).filter(([, v]) => isBool(v))) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

/**
 * Restore a panel's saved open state (or `fallback`) and save every toggle the user makes.
 * `key` may change over time (e.g. per layout); `canSave` vetoes saving while the app itself
 * forces the panel open or shut.
 */
export function rememberFold(
  el: HTMLDetailsElement,
  key: () => string,
  fallback: () => boolean,
  canSave: () => boolean = () => true,
): { restore: () => void } {
  let restoring = false;
  const restore = () => {
    const open = readFolds()[key()] ?? fallback();
    if (el.open === open) return;
    restoring = true;
    el.open = open;
  };
  // 'toggle' fires asynchronously, also after programmatic changes – skip the one restore caused.
  el.addEventListener('toggle', () => {
    if (restoring) {
      restoring = false;
      return;
    }
    if (!canSave()) return;
    try {
      storage().setItem(FOLDS_KEY, JSON.stringify({ ...readFolds(), [key()]: el.open }));
    } catch {
      // storage blocked – ignore
    }
  });
  restore();
  return { restore };
}

// The camera image's width (px) the user dragged it to; like the folds, it's layout, not app state.
const SIM_WIDTH_KEY = 'fotosim.simWidth.v1';

export function loadSimWidth(): number | null {
  try {
    const v: unknown = JSON.parse(storage().getItem(SIM_WIDTH_KEY) ?? 'null');
    return isPos(v) ? v : null;
  } catch {
    return null;
  }
}

/** `null` forgets the saved width (back to the default). */
export function saveSimWidth(px: number | null): void {
  try {
    if (px === null) storage().removeItem(SIM_WIDTH_KEY);
    else storage().setItem(SIM_WIDTH_KEY, JSON.stringify(px));
  } catch {
    // storage blocked – ignore
  }
}

// When someone last waved (epoch ms), for the wave's cooldown across reloads. Embedded: in memory only.
const LAST_WAVE_KEY = 'fotosim.lastWave.v1';

export function loadLastWave(): number | null {
  try {
    const v: unknown = JSON.parse(storage().getItem(LAST_WAVE_KEY) ?? 'null');
    return isPos(v) ? v : null;
  } catch {
    return null;
  }
}

export function saveLastWave(epochMs: number): void {
  try {
    storage().setItem(LAST_WAVE_KEY, JSON.stringify(epochMs));
  } catch {
    // storage blocked – ignore
  }
}
