// Units: focal lengths and sensor dimensions in mm, distances in m, shutter in s.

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

export interface Sensor {
  id: SensorId;
  widthMm: number;
  heightMm: number;
  /** Phones have a fixed aperture; the aperture control is locked. */
  fixedAperture?: number;
  /** Fastest shutter speed; default is a mechanical 1/4000 s. Phones use an electronic shutter. */
  fastestShutterS?: number;
  /** Typical flash guide number at ISO 100 in metres (pop-up ≈ 12, phone LED ≈ 2). */
  flashGuideNumber: number;
  /** The "flash" is a continuous LED: no sync speed, works with any shutter time. */
  ledFlash?: boolean;
  /** Leaf shutter in the lens (6×6): slower top speed, but the flash syncs at every speed. */
  leafShutter?: boolean;
  /** Film: the ISO is the loaded film's speed – no camera mode can change it. */
  isFilm?: boolean;
  /**
   * Film bodies that read the film speed from the cartridge's DX code: the meter always knows the
   * film. Without it the photographer sets the camera's ISO dial (filmDialIso) to match the film.
   */
  dxCoding?: boolean;
  /**
   * Phones merge a burst of frames into one photo (Smart HDR, Deep Fusion, …): N usable frames
   * average out noise by log2(N) stops. Rough estimate per phone generation; 0 for cameras.
   */
  multiFrameStops?: number;
  /**
   * Phones: the built-in back cameras, each with its own sensor and fixed aperture. The focal
   * length picks one (see activeSensor()); widthMm/heightMm/fixedAperture above are the main camera's.
   */
  phoneCameras?: PhoneCamera[];
  /** Compacts: the built-in zoom (the chosen lens doesn't apply). */
  builtInLens?: BuiltInLens;
  /** Digital cameras: pixel count of a representative body (MP). Phones: per module; film: the scanner decides. */
  megapixels?: number;
  /** Built-in lens blur (µm); phones get it per module from activeSensor(). */
  lensBlurUm?: number;
  /**
   * Digital: usable dynamic range at base ISO (stops), see model/dynamicRange.ts. Phones: a single
   * frame of the active module (activeSensor()); film has a fixed latitude instead.
   */
  dynamicRangeStops?: number;
}

/** One built-in phone camera module. */
export interface PhoneCamera {
  /** Full-frame-equivalent focal length as the maker states it. */
  equivalentMm: number;
  widthMm: number;
  heightMm: number;
  aperture: number;
  /** Pixel count of the photo the phone saves by default (MP): quad-Bayer sensors bin 48/50 MP down. */
  outputMegapixels: number;
  /** Blur of the built-in lens on the sensor (µm), see model/resolution.ts. */
  lensBlurUm: number;
  /** Dynamic range of a single frame at base ISO (stops); smaller sensors and pixels hold less. */
  dynamicRangeStops: number;
}

export type LensId =
  | 'kit28_70'
  | 'wide16_35'
  | 'tele70_300'
  | 'tele100_400'
  | 'pro14_24'
  | 'pro24_70'
  | 'pro70_200'
  | 'prime20'
  | 'prime35'
  | 'prime50'
  | 'prime85'
  | 'prime135'
  | 'prime300'
  | 'prime400'
  | 'theoretical';

/** What a lens is built for (how sharp it draws): cheap zoom, f/2.8 zoom, prime – or the one that can't exist. */
export type LensClass = 'kit' | 'pro' | 'prime' | 'theoretical';

/** A lens's optics: focal range (full-frame equivalent), widest aperture and sharpness. */
export interface BuiltInLens {
  cls: LensClass;
  /** Widest aperture at the wide and at the long end; log-interpolated between. */
  maxApertureWide: number;
  maxApertureTele: number;
  /** Focal range in full-frame equivalents; equal for primes. */
  wideEqMm: number;
  teleEqMm: number;
  /**
   * Sharpness on full frame, as blur on the sensor (µm): `bestUm` is what's left stopped down to the
   * sweet spot, `wideOpenUm` the aberrations wide open (they fade as the aperture closes).
   */
  bestUm: number;
  wideOpenUm: number;
}

/** A lens to choose on interchangeable-lens cameras. */
export interface CameraLens extends BuiltInLens {
  id: LensId;
}

/** How film negatives become files. */
export type ScannerId = 'lab' | 'flatbed' | 'filmScanner' | 'cameraScan' | 'drum';

export type Mode = 'auto' | 'P' | 'Av' | 'Tv' | 'M';

export type ElementId = 'person1' | 'person2' | 'background';

/** How a person (or the photographer) moves: tripod/motionless, standing, walking, running, driving. */
export type Motion = 'frozen' | 'still' | 'walk' | 'run' | 'drive';
/** How the photographer moves: as a person, or standing and panning (turning the camera to follow the subject). */
export type CameraMotion = Motion | 'pan';

export interface SceneElement {
  id: ElementId;
  distanceM: number;
  visible: boolean;
  /** Persons only; the background is always 'frozen'. */
  motion: Motion;
}

export interface CameraSettings {
  sensorId: SensorId;
  /** Ignored for phones (fixed aperture). */
  lensId: LensId;
  /** Real (not equivalent) focal length. */
  focalLengthMm: number;
  aperture: number;
  shutterS: number;
  /** Digital: the ISO setting. Film: the loaded film's speed. */
  iso: number;
  autoIso: boolean;
  /**
   * Film bodies without DX coding: the camera's ISO (ASA) dial, which its meter and automatic
   * modes go by. Set to the film's speed whenever a film is loaded; off from it, the shot is
   * over- or underexposed. Ignored by digital and DX bodies.
   */
  filmDialIso: number;
  mode: Mode;
  /** Manual flash switch (ignored in 'auto', where the camera decides). */
  flashOn: boolean;
  stabilized: boolean;
  /** How the photographer holds the camera: 'frozen' = tripod or leaning against something, 'pan' = follows the subject. */
  motion: CameraMotion;
  /** Manual focus distance; overridden while autofocus tracks an element. */
  focusDistanceM: number;
  /** Continuous autofocus target, or null for manual focus. */
  afTarget: ElementId | null;
  /** Digital zoom (crop) factor, 1 = the whole frame. */
  digitalZoom: number;
  /** Film cameras only: how the negatives are scanned. */
  scanner: ScannerId;
  /** Program shift in P (rear dial), ⅓-stop clicks: + = smaller aperture, longer time. 0 elsewhere. */
  programShift: number;
}

export interface Scene {
  lightPresetId: string;
  /** Backlight ("Gegenlicht"): subject in its own shadow, the bright background behind it. */
  backlight: boolean;
  elements: SceneElement[];
}

/** Settings the camera chose itself in the current mode. */
export type AutoField = 'aperture' | 'shutterS' | 'iso' | 'flashOn';
