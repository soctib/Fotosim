// Embed API, version 1: the messages between Fotosim in an iframe and the page that embeds it.
//
// This file is the contract. It has no imports on purpose, so an embedding page can copy it (or
// translate it to plain JS). Fotosim's own code checks at compile time that these unions match
// the model (src/embed/publicDerived.ts), so they can't drift apart silently.
//
// Rules of the road:
// - Every message is an object { type: 'fotosim:<name>', v: 1, id?, ... }. `id` (any string or
//   number) is echoed in the reply. Unknown types are ignored; another `v` answers with
//   fotosim:error, reason 'version'.
// - Fotosim only listens when it runs in an iframe and only to its parent window.
// - `ready` may arrive before the parent listens: send `get` until a `state` comes back.
// - Units: distances m, focal lengths mm, shutter s, exposure in stops (EV). Blur is always in
//   multiples of the sharpness limit (the circle of confusion): ≤ 1 looks sharp.
// - JSON only: no Infinity (sent as null), no functions, no Sets.
// - Adding fields keeps v: 1; renaming or changing a meaning needs v: 2.

export const PROTOCOL_VERSION = 1;

// ---------------------------------------------------------------------------------------------
// Ids

export type SensorId =
  | 'iphoneXR'
  | 'iphone15ProMax'
  | 'fairphone5'
  | 'oneInch'
  | 'mft'
  | 'apsc'
  | 'fullFrame'
  | 'fullFramePro'
  | 'film35'
  | 'film35Dx'
  | 'mf4433'
  | 'mf645'
  | 'mf66'
  | 'mf67';
export type LensId =
  | 'kit28_70' | 'wide16_35' | 'tele70_300' | 'tele100_400'
  | 'pro14_24' | 'pro24_70' | 'pro70_200'
  | 'prime20' | 'prime35' | 'prime50' | 'prime85' | 'prime135' | 'prime300' | 'prime400'
  | 'theoretical';
export type ScannerId = 'lab' | 'flatbed' | 'filmScanner' | 'cameraScan' | 'drum';
export type Mode = 'auto' | 'P' | 'Av' | 'Tv' | 'M';
export type ElementId = 'person1' | 'person2' | 'background';
/** Tripod/motionless, standing, walking, running, driving – for people and for the photographer. */
export type Motion = 'frozen' | 'still' | 'walk' | 'run' | 'drive';
export type LightPresetId = 'sun' | 'cloudy' | 'shade' | 'dusk' | 'office' | 'livingRoom' | 'nightStreet' | 'candle';
export type ControlView = 'camera' | 'sliders';

// ---------------------------------------------------------------------------------------------
// Allowed values as plain data (for JSON schemas, dropdowns, validation on the parent side).
// Tests in Fotosim check these against the model's own tables.

export const SENSOR_IDS: readonly SensorId[] = [
  'iphoneXR', 'iphone15ProMax', 'fairphone5', 'oneInch', 'mft', 'apsc', 'fullFrame', 'fullFramePro',
  'film35', 'film35Dx', 'mf4433', 'mf645', 'mf66', 'mf67',
];
/** Phones (fixed lens and aperture, no lensId, focal lengths only of their built-in cameras). */
export const PHONE_SENSOR_IDS: readonly SensorId[] = ['iphoneXR', 'iphone15ProMax', 'fairphone5'];
/** Film bodies (iso = the loaded film, one of FILM_ISOS). */
export const FILM_SENSOR_IDS: readonly SensorId[] = ['film35', 'film35Dx', 'mf645', 'mf66', 'mf67'];
/**
 * Lenses, named by their focal range (full-frame equivalent mm); `theoretical` (14–400 mm f/2.8, no blur
 * of its own) doesn't exist. The former lens types 'kit', 'fastZoom' and 'prime' are still accepted in
 * `set`: the lens of that type that fits the focal length (fastZoom: theoretical). State never reports them.
 */
export const LENS_IDS: readonly LensId[] = [
  'kit28_70', 'wide16_35', 'tele70_300', 'tele100_400', 'pro14_24', 'pro24_70', 'pro70_200',
  'prime20', 'prime35', 'prime50', 'prime85', 'prime135', 'prime300', 'prime400', 'theoretical',
];
export const SCANNER_IDS: readonly ScannerId[] = ['lab', 'flatbed', 'filmScanner', 'cameraScan', 'drum'];
export const MODES: readonly Mode[] = ['auto', 'P', 'Av', 'Tv', 'M'];
export const ELEMENT_IDS: readonly ElementId[] = ['person1', 'person2', 'background'];
export const MOTIONS: readonly Motion[] = ['frozen', 'still', 'walk', 'run', 'drive'];
/** The photographer: a Motion, or 'pan' – standing and turning the camera to follow the moving subject. */
export type CameraMotion = Motion | 'pan';
export const CAMERA_MOTIONS: readonly CameraMotion[] = ['frozen', 'still', 'pan', 'walk', 'run', 'drive'];
/** Bright → dark. */
export const LIGHT_PRESET_IDS: readonly LightPresetId[] = [
  'sun', 'cloudy', 'shade', 'dusk', 'office', 'livingRoom', 'nightStreet', 'candle',
];
export const CONTROL_VIEWS: readonly ControlView[] = ['camera', 'sliders'];

/** f-numbers in ⅓ stops. `set` snaps to the nearest; the lens's widest aperture limits it (see ack). */
export const APERTURES: readonly number[] = [
  1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22,
];
/**
 * Shutter speeds in s, ⅓ stops, slow → fast. `set` snaps to the nearest. Faster than 1/4000 only
 * on phones (electronic shutter); the camera clamps (see ack).
 */
export const SHUTTER_SPEEDS_S: readonly number[] = [
  30, 25, 20, 15, 13, 10, 8, 6, 5, 4, 3.2, 2.5, 2, 1.6, 1.3, 1, 0.8, 0.6, 0.5, 0.4, 0.3,
  1 / 4, 1 / 5, 1 / 6, 1 / 8, 1 / 10, 1 / 13, 1 / 15, 1 / 20, 1 / 25, 1 / 30, 1 / 40, 1 / 50,
  1 / 60, 1 / 80, 1 / 100, 1 / 125, 1 / 160, 1 / 200, 1 / 250, 1 / 320, 1 / 400, 1 / 500,
  1 / 640, 1 / 800, 1 / 1000, 1 / 1250, 1 / 1600, 1 / 2000, 1 / 2500, 1 / 3200, 1 / 4000,
  1 / 5000, 1 / 6400, 1 / 8000, 1 / 10000, 1 / 12800, 1 / 16000,
];
/** Digital ISO in ⅓ stops. `set` snaps to the nearest. */
export const ISOS: readonly number[] = [
  100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000,
  5000, 6400, 8000, 10000, 12800,
];
/** Film speeds. On a film body `set` snaps `iso` to the nearest of these. */
export const FILM_ISOS: readonly number[] = [100, 160, 200, 400, 800, 1600, 3200];
/**
 * Full-frame equivalent focal lengths, mm. Zooms take any value in this range (clamped), primes
 * snap to the nearest step, phones to their built-in cameras. Easiest for callers: set
 * `camera.equivalentFocalMm` and let Fotosim convert; the ack shows the real focalLengthMm.
 */
export const EQUIVALENT_FOCAL_STEPS_MM: readonly number[] = [14, 18, 24, 28, 35, 50, 70, 85, 105, 135, 200, 300, 400];
/** Distances (focus, elements), m. Closer than the lens's near limit is clamped (see ack). */
export const DISTANCE_RANGE_M = { min: 0.3, max: 1000 } as const;
export const DIGITAL_ZOOM_RANGE = { min: 1, max: 20 } as const;
/** Program shift in P, ⅓-stop clicks. */
export const PROGRAM_SHIFT_RANGE = { min: -60, max: 60 } as const;

/**
 * What `set` may change in simplified mode (ui.simple true): what a user can change there too. Anything
 * else answers error reason 'simple'; send ui: { simple: false } in the same patch. `ui` fields are always allowed.
 */
export const SIMPLE_MODE_FIELDS = {
  camera: ['aperture', 'shutterS', 'focalLengthMm', 'equivalentFocalMm', 'focusDistanceM'],
  scene: ['lightPresetId'],
  sceneElement: ['distanceM'],
} as const;

// ---------------------------------------------------------------------------------------------
// State (what `set` patches and `state` / `ack` report)

/** The stored camera settings. In automatic modes some of them are overruled: see `PublicDerived.effective`. */
export interface CameraSettings {
  sensorId: SensorId;
  /** Ignored for phones and compacts (built-in lens). */
  lensId: LensId;
  /** Real (not full-frame equivalent) focal length, mm. Snapped to the lens's range. */
  focalLengthMm: number;
  /** f-number. */
  aperture: number;
  /** Seconds. */
  shutterS: number;
  /** Digital: the ISO setting. Film: the loaded film's speed. */
  iso: number;
  autoIso: boolean;
  /** Film bodies without DX coding: the ISO dial the meter goes by. `set` with `iso` on a film body sets it to match unless given. */
  filmDialIso: number;
  mode: Mode;
  /** Manual flash switch (ignored in 'auto'). */
  flashOn: boolean;
  stabilized: boolean;
  /**
   * How the photographer holds the camera; 'frozen' = tripod. 'pan': standing, the camera turns to
   * follow the AF target if it moves, else the moving person nearest the focus distance (nothing
   * moving: like 'still'); that subject stays nearly sharp, everything else smears with the turn.
   */
  motion: CameraMotion;
  /** Manual focus distance, m. Overridden while `afTarget` is set. */
  focusDistanceM: number;
  /** Continuous autofocus on an element, or null for manual focus. */
  afTarget: ElementId | null;
  /** Digital zoom (crop) factor, 1 = whole frame. */
  digitalZoom: number;
  /** Film bodies: how the negatives are scanned. */
  scanner: ScannerId;
  /** Program shift in P, ⅓-stop clicks. */
  programShift: number;
}

export interface SceneElement {
  id: ElementId;
  distanceM: number;
  visible: boolean;
  /** The background never moves (always 'frozen'). */
  motion: Motion;
}

export interface Scene {
  lightPresetId: LightPresetId;
  /** Subject in its own shadow, bright background behind it. */
  backlight: boolean;
  /** Always all three elements, in this order: person1, person2, background. */
  elements: SceneElement[];
}

export interface UiState {
  /** Simplified mode: fixed beginner setup, only aperture, shutter and focal length shown. */
  simple: boolean;
  controlView: ControlView;
  /** Graph: logarithmic distance axis. */
  logScale: boolean;
  /** Graph: blur curve, threshold line and y axis. */
  showDetails: boolean;
  /** Camera image: blur and grain shown magnified (the "Lupe" checkbox under the image). Allowed in simplified mode. */
  loupe: boolean;
}

export interface State {
  camera: CameraSettings;
  scene: Scene;
  ui: UiState;
}

// ---------------------------------------------------------------------------------------------
// Derived values: what the photo looks like

/** Subject exposure, ±1 stop = slight, ±2 = strong. */
export type ExposureClass = 'strongUnder' | 'slightUnder' | 'ok' | 'slightOver' | 'strongOver';
/** Smear in multiples of the sharpness limit: ≤ 1 sharp, ≤ 2 slight, ≤ 4 visible, beyond strong. */
export type MovementClass = 'sharp' | 'slight' | 'visible' | 'strong';
/** Camera shake at this shutter speed: fine handheld, needs the stabiliser, needs a tripod. */
export type ShakeClass = 'safe' | 'needsIS' | 'needsTripod';
/** Noise at normal viewing size (screen, small print). */
export type NoiseClass = 'low' | 'medium' | 'high' | 'veryHigh';
/** What limits the detail in the photo most. */
export type ResolutionFactor =
  | 'pixels'
  | 'diffraction'
  | 'lens'
  | 'defocus'
  | 'motion'
  | 'shake'
  | 'processing'
  | 'film'
  | 'scanner';
export type OutputTargetId = 'phone' | 'fullHd' | 'uhd' | 'p10x15' | 'p13x18' | 'a4' | 'a3' | 'p50x70' | 'p100x150';
export type OutputVerdict = 'sharp' | 'ok' | 'soft';
/** An image layer: the sky (or the wall indoors) or an element. */
export type Layer = 'sky' | ElementId;
/** Settings an automatic mode decides. */
export type AutoField = 'aperture' | 'shutterS' | 'iso' | 'flashOn';

export interface ElementView {
  id: ElementId;
  /** German name, e.g. "Person 1", "Hintergrund". */
  label: string;
  visible: boolean;
  /** Distance as photographed, m (never closer than the lens's near limit). */
  distanceM: number;
  /** Defocus blur, multiples of the sharpness limit. */
  focusBlur: number;
  /**
   * Motion blur from its own and the photographer's movement, multiples of the sharpness limit. With
   * flash the burst freezes the flash's share of the light (smear over `flash.durationS`), the ambient
   * rest smears over the shutter time as a ghost, which counts once it carries more than 5 % of the
   * light (fully from 25 %): the larger of the two.
   */
  movementBlur: number;
  /** Share of its light from the flash, 0…1 (null when the flash is off). Far beyond the flash's reach ≈ 0. */
  flashShare: number | null;
  movementCls: MovementClass;
  /** focusBlur ≤ 1 and movementBlur ≤ 1. Camera shake is separate: see `shake`. */
  sharp: boolean;
}

export interface PublicDerived {
  /** What the camera actually uses (automatic modes overrule the stored values). */
  effective: {
    aperture: number;
    shutterS: number;
    iso: number;
    focusDistanceM: number;
    flashOn: boolean;
    /** Which of these the current mode set by itself. */
    auto: AutoField[];
  };
  exposure: {
    /** The subject's exposure relative to correct, stops (+ = too bright). With flash: as lit. */
    subjectStops: number;
    cls: ExposureClass;
    /** What the light meter shows, stops. Differs from subjectStops only on film with a wrong dial. */
    meterStops: number;
    /** Exposure from the ambient light alone, stops. */
    ambientStops: number;
    /** Light on the subject, EV at ISO 100. */
    sceneEv100: number;
  };
  /** Film bodies only. */
  film: { dialIso: number; dx: boolean; mismatchStops: number } | null;
  /** The element in focus, or null if nothing is. */
  subject: (ElementView & { relativeSpeedMs: number }) | null;
  elements: ElementView[];
  /** Depth of field, m. farM is null when it reaches infinity. */
  dof: { nearM: number; farM: number | null; totalM: number | null };
  /** Focus here and everything from half this distance to infinity is sharp, m. */
  hyperfocalM: number;
  shake: {
    /** Longest handheld shutter time, s – without and with the stabiliser. */
    limitS: number;
    limitIsS: number;
    cls: ShakeClass;
    /** Shake blur, multiples of the sharpness limit (applies to the whole frame). */
    blurFactor: number;
  };
  noise: {
    cls: NoiseClass;
    /** The ISO a full-frame camera would need for the same noise. */
    equivalentIso: number;
  };
  resolution: {
    /** Detail the photo really holds, megapixels. */
    effectiveMp: number;
    /** Pixels in the file (after any digital zoom), megapixels. */
    nominalMp: number;
    bottleneck: ResolutionFactor;
    /** The largest loss against what the sensor/film could deliver, or null if close to it. */
    mainLoss: ResolutionFactor | null;
  };
  outputSize: {
    /**
     * Every screen and print size, from 30 cm ('close') and at normal distance, with its verdict and what keeps
     * it from sharp (too little detail, noise, both).
     */
    results: { id: OutputTargetId; view: 'close' | 'normal'; verdict: OutputVerdict; limits: ('resolution' | 'noise')[] }[];
    /** Largest print that's sharp up close, else the largest that's ok, else null. */
    close: { id: OutputTargetId; verdict: OutputVerdict } | null;
    /** The verdict at normal viewing distance. */
    normal: OutputVerdict;
  };
  /** Layers blown out to white / sunk to black. */
  dynamicRange: { clipped: Layer[]; crushed: Layer[] };
  /**
   * Flash on (null when off). `zone`: where the flash helps, m, ambient light included (never null
   * any more; kept nullable for v1). A boundary the ambient light already clears is null.
   */
  flash: {
    zone: {
      /**
       * The ambient light alone is enough: the flash fires at minimum power as fill flash;
       * `maxRangeM` is then how far it still gives ≥ 25 % of the light.
       */
      fill: boolean;
      /** Closer: overexposed even at minimum power. */
      tooCloseM: number | null;
      /** Up to here full power is enough for a correct exposure. */
      maxRangeM: number | null;
      /** Farther: at least 1 stop under. */
      slightUnderM: number | null;
      /** Farther: at least 2 stops under, the flash barely matters. */
      strongUnderM: number | null;
    } | null;
    /** TTL turned the flash down by this much, stops. */
    powerReductionStops: number;
    /** How long the burst lasts, s: 1/1000 at full power, half per stop of reduction, down to 1/20000. */
    durationS: number;
  } | null;
  framing: {
    /** Full-frame equivalent focal length of the photo as shown (with digital zoom), mm. */
    equivalentFocalMm: number;
    /** Horizontal angle of view, degrees. */
    angleOfViewDeg: number;
    digitalZoom: number;
    cropFactor: number;
    /** Full-frame equivalent aperture (depth of field). */
    equivalentAperture: number;
    /** The lens won't focus closer, m. */
    minDistanceM: number;
  };
}

// ---------------------------------------------------------------------------------------------
// Hiding what a task doesn't need

/** Top-level blocks of the page. */
export type PartId =
  | 'title'
  | 'allSettings'
  | 'graph'
  | 'image'
  | 'bars'
  | 'quality'
  | 'scene'
  | 'camera'
  | 'controls'
  | 'infobox'
  | 'costs';

/** Single controls: the slider column and the scene panel. */
export type ControlId =
  | 'sensor'
  | 'film'
  | 'scanner'
  | 'mode'
  | 'aperture'
  | 'shutter'
  | 'iso'
  | 'autoIso'
  | 'flash'
  | 'lens'
  | 'focalLength'
  | 'digitalZoom'
  | 'stabilized'
  | 'cameraMotion'
  | 'autofocus'
  | 'focus'
  | 'light'
  | 'backlight'
  | 'element:person1'
  | 'element:person2'
  | 'element:background';

/**
 * Whitelist: anything not listed is hidden completely. `parts` left out = all parts; `controls`
 * left out = all controls of the shown parts. No `show` at all = everything as usual.
 */
export interface ShowConfig {
  parts?: PartId[];
  controls?: ControlId[];
}

/**
 * Functions the user can't change while a config locks them (the page still can, with `set`). Shown but
 * not operable; touching them says it's fixed for this task.
 * - 'mode': mode buttons, the mode dial, and on classic film bodies moving the speed dial or aperture
 *   ring onto or off "A" (that's how those bodies change mode). Hide `allSettings` too: switching to
 *   simplified mode sets Av.
 */
/** mode: the exposure mode. positions: the distances of persons and background (graph dragging, scene panel). */
export type LockId = 'mode' | 'positions';
export const LOCK_IDS: readonly LockId[] = ['mode', 'positions'];

// ---------------------------------------------------------------------------------------------
// Messages

interface Base<T extends string> {
  type: T;
  v: typeof PROTOCOL_VERSION;
  id?: string | number;
}

export interface ScenePatch {
  lightPresetId?: LightPresetId;
  backlight?: boolean;
  /** Matched by id; unknown ids are an error. */
  elements?: { id: ElementId; distanceM?: number; visible?: boolean; motion?: Motion }[];
}

export interface StatePatch {
  /**
   * Values snap to the nearest allowed one (see the consts above). `equivalentFocalMm` is a
   * convenience: the full-frame equivalent focal length, converted to the sensor's real one
   * (give it or `focalLengthMm`, not both). Changing sensor or lens without a focal length keeps
   * the angle of view. `iso` on a film body loads that film and sets the dial to match (unless
   * `filmDialIso` is given too).
   */
  camera?: Partial<CameraSettings> & { equivalentFocalMm?: number };
  scene?: ScenePatch;
  ui?: Partial<UiState>;
}

/** Parent → Fotosim. */
export type ParentMessage =
  | (Base<'fotosim:set'> & StatePatch)
  | Base<'fotosim:get'>
  | Base<'fotosim:reset'>
  /** Each config replaces the last one: what it leaves out is shown / unlocked again. */
  | (Base<'fotosim:config'> & EmbedConfig)
  /**
   * A person waves at the camera, right away (about 3 s; the arm smears in a slow exposure). Without
   * `person` the biggest one in the frame. Only visible persons who aren't driving can wave.
   * Answered with `ack` (state unchanged), or `error` 'wave'.
   */
  | (Base<'fotosim:wave'> & { person?: Exclude<ElementId, 'background'> });

/** Why a request failed. `field` names the offending field or id where there is one. */
export type ErrorReason =
  /** Wrong `v`. */
  | 'version'
  /** Unknown field or a value of the wrong type or range. */
  | 'field'
  /** The patch touches a control simplified mode hides; send ui: { simple: false } with it. */
  | 'simple'
  /** Unknown PartId / ControlId in config. */
  | 'part'
  | 'control'
  /** Unknown LockId in config. */
  | 'lock'
  /** Nobody can wave: the person is hidden or driving (`message` 'nobody'), or the user's system asks for reduced motion ('reducedMotion'). */
  | 'wave'
  /** A bug in Fotosim while handling the request; `message` says what. The state may have changed (see the next `get`). */
  | 'internal';

/** The body of fotosim:config. */
export interface EmbedConfig {
  show?: ShowConfig;
  lock?: LockId[];
  /**
   * false: nobody waves on their own (the easter egg after a stretch of stillness); only
   * `fotosim:wave` makes someone wave. Default (missing) true.
   */
  autoWave?: boolean;
}

export interface StateSnapshot {
  state: State;
  derived: PublicDerived;
  /** The config in force, as last sent (`{}` before any config). */
  config: EmbedConfig;
}

/** Fotosim → parent. */
export type FotosimMessage =
  /** Once at start. `version` is Fotosim's app version. */
  | (Base<'fotosim:ready'> & { version: string })
  /** Reply to `get` (with its id), and after the user changed something (debounced, no id). */
  | (Base<'fotosim:state'> & StateSnapshot)
  /** Reply to `set`, `reset` and `config`: the state after the change. */
  | (Base<'fotosim:ack'> & StateSnapshot)
  | (Base<'fotosim:error'> & { reason: ErrorReason; field?: string; message?: string })
  /** Content height in CSS px, for sizing the iframe: after ready, after config, on every change. */
  | (Base<'fotosim:size'> & { height: number });
