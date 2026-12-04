// One pure function from (settings, scene) to everything the UI renders.
// Graph, bars and simulation all read from this result, so they never disagree.

import { activeLens } from './lens';
import { lightPreset } from '../data/lightPresets';
import { SCANNERS } from '../data/scanners';
import { SENSORS } from '../data/sensors';
import { applyAutofocus, focusedElement } from './autofocus';
import { costs, type Costs } from './costs';
import { activeSensor } from './focal';
import { displayStops, dynamicRange, layerTone, sceneContrast, type DynamicRange, type LayerTone } from './dynamicRange';
import { classifyExposure, exposureOffsetStops, type ExposureClass } from './exposure';
import {
  flashDurationS,
  flashFullOffsetStops,
  flashMovementBlur,
  flashShare,
  flashZone,
  classifyFlashFreeze,
  type FlashFreezeClass,
  litOffsetStops,
  ttlPowerReductionStops,
  type FlashZone,
} from './flash';
import { filmMismatchStops, meterIso } from './film';
import { autoIsoMax, maxApertureFor, resolveMode } from './modes';
import { fastestShutterS } from './stops';
import { classifyNoise, equivalentIso, noiseAmount, noiseIndexStops, type NoiseClass } from './noise';
import { outputSize, type OutputSize } from './outputSize';
import {
  BAYER_BLUR_FACTOR,
  diffractionBlurUm,
  effectiveResolution,
  filmBlurUm,
  lensBlurCause,
  lensBlurUm,
  processingBlurUm,
  shakeBlurUm,
  type LensCause,
  type Resolution,
} from './resolution';
import {
  blurDiscMm,
  blurFractionOfWidth,
  circleOfConfusionMm,
  cropFactor,
  croppedSensor,
  MAX_DIGITAL_ZOOM,
  depthOfField,
  equivalentAperture,
  equivalentFocalLengthMm,
  frameHeightFraction,
  horizontalAngleOfViewDeg,
  hyperfocalDistanceM,
  minDistanceM,
  relativeBlur,
  type DepthOfField,
} from './optics';
import {
  classifyMovement,
  movementBlurFractionOfWidth,
  relativeMovementBlur,
  relativeSpeedMs,
  cameraHeightM,
  panTarget,
  pannedSpeedMs,
  type MovementClass,
} from './motion';
import {
  classifyShake,
  handheldLimitS,
  handheldLimitWithIsS,
  motionHandheldLimitS,
  shakeBlurFactor,
  type ShakeClass,
} from './shake';
import type { AutoField, BuiltInLens, CameraSettings, ElementId, Scene, Sensor } from './types';

/** Assumed height of a person for framing. */
export const PERSON_HEIGHT_M = 1.75;

export interface DerivedElement {
  id: ElementId;
  distanceM: number;
  visible: boolean;
  relativeBlur: number;
  blurFractionOfWidth: number;
  /**
   * Brightness to draw the layer with (stops): its exposure relative to how the scenery is drawn,
   * which already shows the preset's front-light contrast, as the medium shows it (displayStops:
   * film and HDR phones squeeze highlights). Persons: their exposure.
   */
  exposureOffsetStops: number;
  /** Where the layer sits between highlight clip and shadow floor. */
  tone: LayerTone;
  /** Fraction of the frame height a person at this distance fills (persons only). */
  frameHeightFraction: number;
  /** Image-height fraction per metre of object size at this distance (for laying out the simulated image). */
  heightFractionPerM: number;
  /** Speed across the frame relative to the photographer (m/s). */
  relativeSpeedMs: number;
  /**
   * With flash: the share of this element's light from the flash, whose part the burst freezes
   * (smear over the flash duration), and the ambient ghost's smear over the whole shutter time
   * (fractions of the image width). `movementBlur` weighs both by their share. Null without flash.
   */
  flashFreeze: {
    share: number;
    /** What the share means: no / faint / full ghost, or the flash hardly matters (ambient, out of reach). */
    cls: FlashFreezeClass;
    frozenBlurFractionOfWidth: number;
    ghostBlurFractionOfWidth: number;
  } | null;
  /** A person driving sits in a car (drawn as one, the face in the open side window). */
  inCar: boolean;
  /**
   * Height of the camera above the ground (m), the same for every element: eye height standing, or
   * seated when the photographer drives (level with a driver in the next car). Per element so the
   * image layout of each layer works from the element alone.
   */
  cameraHeightM: number;
  /** Sideways smear from movement, relative to the circle of confusion (≤ 1 = sharp). */
  movementBlur: number;
  /**
   * How soft this element is in the photo as a whole, relative to the circle of confusion (≤ 1 =
   * sharp): its defocus and movement plus what blurs the whole frame alike – shake, diffraction,
   * lens, pixels, noise filter, film, scan – combined as root sum of squares. Set after the
   * resolution is known; persons smile on it.
   */
  photoBlur: number;
  /** The same smear as a fraction of the image width (for rendering). */
  movementBlurFractionOfWidth: number;
}

/** An image layer: the backdrop (sky or walls) or one of the elements. */
export type Layer = 'sky' | ElementId;

export interface Derived {
  settings: CameraSettings;
  autoFields: Set<AutoField>;
  /** Sensor in use (phones: the built-in camera chosen by the focal length), uncropped. */
  sensor: Sensor;
  /** Fastest shutter speed this camera type offers. */
  fastestShutterS: number;
  /** Widest aperture the current lens (or phone) allows at this focal length. */
  maxAperture: number;
  /** Near limit of the current lens: focus and elements can't get closer. */
  minDistanceM: number;
  crop: number;
  /** Circle of confusion for the photo as shown (smaller when cropped). */
  cocMm: number;
  /** Lens-side values: the optical focal length and aperture in full-frame terms (no digital zoom). */
  equivalentFocalMm: number;
  equivalentAperture: number;
  /** Angle of view of the photo as shown. */
  angleOfViewDeg: number;
  /** Depth of field of the photo as shown – narrower when cropped. */
  dof: DepthOfField;
  /**
   * Digital zoom: the crop factor, the framing it matches in full-frame terms and the depth of field
   * the uncropped photo had. derive() treats the crop as a smaller sensor (croppedSensor()), so
   * elements, blur, noise, shake and resolution all describe the cropped photo.
   */
  zoom: { factor: number; equivalentFocalMm: number; dofUncropped: DepthOfField };
  hyperfocalM: number;
  /** Light on the subject (EV100): the preset's, darker in backlight. */
  sceneEv100: number;
  ambientOffsetStops: number;
  /** Exposure of the focused subject (ambient + flash). Drives the exposure bar. */
  exposureOffsetStops: number;
  /** What the camera's light meter shows: film with a wrongly set dial reads "correct" while the film is off. */
  meterOffsetStops: number;
  /** Film: the dial the meter goes by (the film's speed with DX coding) and how far that puts the film off. */
  film: { dialIso: number; dx: boolean; mismatchStops: number } | null;
  exposureClass: ExposureClass;
  /** Auto ISO is at its upper limit and the subject is still too dark: that limit, else null. */
  autoIsoCapped: number | null;
  /**
   * Dynamic range: clip and floor, the backdrop layer (sky or walls; drawn with the background
   * element's blur), and which visible layers are blown out or drowned in black.
   */
  dynamicRange: DynamicRange & {
    sky: { exposureOffsetStops: number; tone: LayerTone };
    clipped: Layer[];
    crushed: Layer[];
  };
  /** Flash on: its zone (null while the ambient light alone is enough) and the TTL power reduction. */
  /** `durationS`: how long the burst lasts (it freezes movement in the flash's share of the light). */
  flash: { zone: FlashZone; powerReductionStops: number; durationS: number } | null;
  /** Handheld limits for the photographer's movement (Infinity on a tripod). */
  /** `blurFactor`: shutter time ÷ handheld limit; `blurUm`: the smear on the sensor (cropped frame), µm. */
  shake: { limitS: number; limitIsS: number; cls: ShakeClass; blurFactor: number; blurUm: number };
  /** Visible persons smeared visibly by movement (movementBlur > 1), nearest first. */
  movementBlurred: ElementId[];
  /** The element in focus (tracked, or nearest to the focus distance) and its movement smear; null if nothing is visible. */
  subject: { id: ElementId; relativeSpeedMs: number; movementBlur: number; movementCls: MovementClass } | null;
  noise: { indexStops: number; cls: NoiseClass; amount: number; equivalentIso: number };
  /** Detail in the photo of the subject in focus (whole frame if nothing is in focus). */
  resolution: Resolution;
  /** The lens in front of the sensor: the chosen one or the compact's own (null for phones). */
  lens: BuiltInLens | null;
  /** What would make the lens draw sharper (null for phones: their lens is fixed). */
  lensCause: LensCause | null;
  /** Which screens and print sizes the photo still looks good on. */
  outputSize: OutputSize;
  elements: DerivedElement[];
  /** Rough price of the gear in use: camera or phone, lens, tripod. */
  costs: Costs;
  /** Relative blur at any distance for the current settings (for drawing the sharpness curve). */
  blurAt: (distanceM: number) => number;
  /** Blur disc as a fraction of the image width at any distance (for rendering parts of a figure). */
  blurFractionAt: (distanceM: number) => number;
}

export function derive(rawInput: CameraSettings, rawScene: Scene): Derived {
  // The lens won't focus closer than its near limit, and the image of anything closer is taken
  // as if at that limit. Applied here rather than stored, so zooming back out restores the scene.
  const near = (m: number) => Math.max(minDistanceM(rawInput.focalLengthMm), m);
  const input = { ...rawInput, focusDistanceM: near(rawInput.focusDistanceM) };
  const scene = { ...rawScene, elements: rawScene.elements.map((el) => ({ ...el, distanceM: near(el.distanceM) })) };
  const optical = activeSensor(SENSORS[input.sensorId], input.focalLengthMm);
  const zoom = Math.min(MAX_DIGITAL_ZOOM, Math.max(1, input.digitalZoom));
  // The photo as shown: everything below that depends on the frame uses the cropped sensor;
  // the lens and the camera's own decisions use the real one.
  const sensor = croppedSensor(optical, zoom);
  const preset = lightPreset(scene.lightPresetId);
  const contrast = sceneContrast(preset, scene.backlight);
  const sceneEv100 = contrast.subjectEv100;
  const background = scene.elements.find((el) => el.id === 'background');
  const highlights = {
    brightestStops: Math.max(contrast.skyStops, background?.visible ? contrast.sceneryStops : -Infinity),
    clipStops: dynamicRange(optical, 100).clipStops,
  };
  // The camera decides by the ISO its meter knows (film: the dial, unless it reads the DX code);
  // the picture then gets the loaded film's real speed.
  const believed = resolveMode({ ...applyAutofocus(input, scene), iso: meterIso(input, optical) }, optical, sceneEv100, highlights);
  const autoFields = believed.autoFields;
  const settings = optical.isFilm ? { ...believed.settings, iso: input.iso } : believed.settings;
  const mismatch = filmMismatchStops(input, optical);
  const { focalLengthMm: f, aperture: N, shutterS: t, iso, focusDistanceM: focus } = settings;
  const crop = cropFactor(sensor);
  const opticalCrop = cropFactor(optical);

  const ambient = exposureOffsetStops(sceneEv100, N, t, iso);
  let flash: Derived['flash'] = null;
  let subject = ambient;
  if (settings.flashOn) {
    const gn = sensor.flashGuideNumber;
    const fullAtFocus = flashFullOffsetStops(gn, N, iso, focus);
    // TTL metering goes by the dial too: it sees everything `mismatch` stops darker or brighter.
    const reduction = ttlPowerReductionStops(ambient - mismatch, fullAtFocus - mismatch);
    subject = litOffsetStops(ambient, fullAtFocus, reduction);
    flash = { zone: flashZone(gn, N, iso, ambient), powerReductionStops: reduction, durationS: flashDurationS(reduction) };
  }

  const dr = dynamicRange(sensor, iso);
  // Panning follows one moving element; with nothing moving it's just standing.
  const panned = settings.motion === 'pan' ? panTarget(scene.elements, focus, settings.afTarget) : null;
  const elements: DerivedElement[] = scene.elements.map((el) => {
    // The scenery has its own contrast to the subject; the flash adds the same light to everything at a distance.
    const own = el.id === 'background' ? contrast.sceneryStops : 0;
    const drawn = el.id === 'background' ? preset.sceneryStops : 0;
    let brightness = ambient + own;
    let share = 0;
    if (flash) {
      const full = flashFullOffsetStops(sensor.flashGuideNumber, N, iso, el.distanceM);
      brightness = litOffsetStops(ambient + own, full, flash.powerReductionStops);
      share = flashShare(ambient + own, full - flash.powerReductionStops);
    }
    const speed = settings.motion === 'pan' ? pannedSpeedMs(el, panned) : relativeSpeedMs(el.motion, settings.motion);
    const ambientBlur = relativeMovementBlur(speed, t, f, el.distanceM, sensor);
    const ambientFraction = movementBlurFractionOfWidth(speed, t, f, el.distanceM, sensor);
    const burst = flash ? Math.min(t, flash.durationS) : t;
    const frozenBlur = relativeMovementBlur(speed, burst, f, el.distanceM, sensor);
    const frozenFraction = movementBlurFractionOfWidth(speed, burst, f, el.distanceM, sensor);
    return {
      id: el.id,
      distanceM: el.distanceM,
      visible: el.visible,
      relativeBlur: relativeBlur(f, N, focus, el.distanceM, sensor),
      blurFractionOfWidth: blurFractionOfWidth(f, N, focus, el.distanceM, sensor),
      exposureOffsetStops: displayStops(brightness, dr) - displayStops(drawn, dr),
      tone: layerTone(brightness, dr),
      frameHeightFraction:
        el.id === 'background' ? NaN : frameHeightFraction(f, PERSON_HEIGHT_M, el.distanceM, sensor),
      heightFractionPerM: frameHeightFraction(f, 1, el.distanceM, sensor),
      relativeSpeedMs: speed,
      inCar: el.id !== 'background' && el.motion === 'drive',
      cameraHeightM: cameraHeightM(settings.motion),
      flashFreeze: flash
        ? {
            share,
            cls: classifyFlashFreeze(share, flash.powerReductionStops),
            frozenBlurFractionOfWidth: frozenFraction,
            ghostBlurFractionOfWidth: ambientFraction,
          }
        : null,
      movementBlur: flashMovementBlur(share, frozenBlur, ambientBlur),
      movementBlurFractionOfWidth: flashMovementBlur(share, frozenFraction, ambientFraction),
      photoBlur: 0, // set once the resolution is known (below)
    };
  });

  // The backdrop is "infinitely" far: no flash reaches it.
  const skyBrightness = ambient + contrast.skyStops;
  const sky = {
    exposureOffsetStops: displayStops(skyBrightness, dr) - displayStops(preset.skyStops, dr),
    tone: layerTone(skyBrightness, dr),
  };
  const layers: { id: Layer; tone: LayerTone }[] = [
    { id: 'sky', tone: sky.tone },
    ...elements.filter((e) => e.visible).map((e) => ({ id: e.id, tone: e.tone })),
  ];

  const focused = focusedElement(elements, focus, settings.afTarget);
  const subjectInfo: Derived['subject'] = focused && {
    id: focused.id,
    relativeSpeedMs: focused.relativeSpeedMs,
    movementBlur: focused.movementBlur,
    movementCls: classifyMovement(focused.movementBlur),
  };

  const multiFrame = sensor.multiFrameStops ?? 0;
  const noiseIdx = noiseIndexStops(iso, crop, subject, multiFrame);
  const shakeFactor = shakeBlurFactor(t, f, crop, settings.stabilized, settings.motion);
  const cocMm = circleOfConfusionMm(sensor);

  // Noise reduction runs on the whole frame, before any crop.
  const uncroppedNoiseIdx = noiseIdx - 2 * Math.log2(zoom);
  const resolution = subjectResolution(settings, optical, zoom, uncroppedNoiseIdx, cocMm, shakeFactor, focused);
  // Shake and the system blur are the same for every element.
  const frameBlur = Math.hypot(shakeBlurUm(shakeFactor, cocMm), resolution.systemBlurUm) / (cocMm * 1000);
  for (const el of elements) el.photoBlur = Math.hypot(el.relativeBlur, el.movementBlur, frameBlur);

  return {
    settings,
    autoFields,
    sensor: optical,
    maxAperture: maxApertureFor(settings, optical),
    minDistanceM: minDistanceM(f),
    fastestShutterS: fastestShutterS(optical),
    crop: opticalCrop,
    cocMm,
    equivalentFocalMm: equivalentFocalLengthMm(f, optical),
    equivalentAperture: equivalentAperture(N, optical),
    angleOfViewDeg: horizontalAngleOfViewDeg(f, sensor),
    dof: depthOfField(f, N, focus, sensor),
    zoom: {
      factor: zoom,
      equivalentFocalMm: equivalentFocalLengthMm(f, sensor),
      dofUncropped: depthOfField(f, N, focus, optical),
    },
    hyperfocalM: hyperfocalDistanceM(f, N, sensor),
    sceneEv100,
    ambientOffsetStops: ambient,
    exposureOffsetStops: subject,
    meterOffsetStops: subject - mismatch,
    film: optical.isFilm ? { dialIso: meterIso(input, optical), dx: !!optical.dxCoding, mismatchStops: mismatch } : null,
    exposureClass: classifyExposure(subject),
    autoIsoCapped:
      autoFields.has('iso') && iso >= autoIsoMax(settings.flashOn) && classifyExposure(subject).endsWith('Under')
        ? autoIsoMax(settings.flashOn)
        : null,
    dynamicRange: {
      ...dr,
      sky,
      clipped: layers.filter((l) => l.tone.state === 'clipped').map((l) => l.id),
      crushed: layers.filter((l) => l.tone.state === 'crushed').map((l) => l.id),
    },
    flash,
    shake: {
      limitS: motionHandheldLimitS(handheldLimitS(f, crop), settings.motion),
      limitIsS: motionHandheldLimitS(handheldLimitWithIsS(f, crop), settings.motion),
      cls: classifyShake(t, f, crop, settings.stabilized, settings.motion),
      blurFactor: shakeFactor,
      blurUm: shakeBlurUm(shakeFactor, cocMm),
    },
    movementBlurred: elements
      .filter((e) => e.id !== 'background' && e.visible && e.movementBlur > 1)
      .sort((a, b) => a.distanceM - b.distanceM)
      .map((e) => e.id),
    subject: subjectInfo,
    noise: {
      indexStops: noiseIdx,
      cls: classifyNoise(noiseIdx),
      amount: noiseAmount(noiseIdx),
      equivalentIso: equivalentIso(iso, crop, multiFrame),
    },
    resolution,
    lens: optical.phoneCameras ? null : activeLens(optical, settings.lensId),
    lensCause: optical.lensBlurUm === undefined ? lensBlurCause(activeLens(optical, settings.lensId), f * opticalCrop, N) : null,
    outputSize: outputSize(resolution.effectiveMp, sensor.widthMm / sensor.heightMm, noiseIdx),
    elements,
    costs: costs(input.sensorId, settings.lensId, settings.motion, optical.fixedAperture !== undefined),
    blurAt: (distanceM) => relativeBlur(f, N, focus, distanceM, sensor),
    blurFractionAt: (distanceM) => blurFractionOfWidth(f, N, focus, distanceM, sensor),
  };
}

/**
 * Effective resolution for the subject in focus: the file's pixels (film: the scanner's), the
 * optics at this aperture, the subject's defocus and movement, shake and noise reduction.
 */
function subjectResolution(
  settings: CameraSettings,
  sensor: Sensor,
  zoom: number,
  noiseIdx: number,
  cocMm: number,
  shakeFactor: number,
  focused: DerivedElement | null,
): Resolution {
  const { focalLengthMm: f, aperture: N, iso, focusDistanceM: focus } = settings;
  // Pixel pitch and lens come from the real sensor; the frame is the crop.
  const areaUm2 = sensor.widthMm * sensor.heightMm * 1e6;
  const W = sensor.widthMm / zoom;
  const H = sensor.heightMm / zoom;
  const crop = cropFactor(sensor);
  const lens = sensor.lensBlurUm ?? lensBlurUm(activeLens(sensor, settings.lensId), f * crop, N, 1 / crop);
  const common = {
    diffraction: diffractionBlurUm(N),
    lens,
    defocus: focused ? blurDiscMm(f, N, focus, focused.distanceM) * 1000 : 0,
    // With flash part of the subject is frozen: the share-weighted smear (see flashMovementBlur).
    motion: focused ? focused.movementBlur * cocMm * 1000 : 0,
    shake: shakeBlurUm(shakeFactor, cocMm),
  };
  if (sensor.isFilm) {
    const scanner = SCANNERS[settings.scanner];
    const pitch = scanner.pitchUm ?? Math.sqrt(areaUm2 / (scanner.outputMegapixels! * 1e6));
    return effectiveResolution({
      frameWidthMm: W,
      frameHeightMm: H,
      pixelPitchUm: pitch,
      samplingFactor: scanner.pitchUm ? 1 : BAYER_BLUR_FACTOR,
      scannerBlurUm: scanner.blurUm,
      blurs: { ...common, film: filmBlurUm(iso) },
    });
  }
  const pitch = Math.sqrt(areaUm2 / ((sensor.megapixels ?? 24) * 1e6));
  return effectiveResolution({
    frameWidthMm: W,
    frameHeightMm: H,
    pixelPitchUm: pitch,
    samplingFactor: BAYER_BLUR_FACTOR,
    blurs: { ...common, processing: processingBlurUm(noiseIdx, pitch, !!sensor.phoneCameras) },
  });
}
