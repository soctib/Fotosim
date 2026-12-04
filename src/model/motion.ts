// Movement of the photographer and the persons. Two separate effects:
//  - shake: the photographer's body moving makes the camera wobble (see shake.ts), and
//  - movement blur: something crossing the frame during the exposure smears sideways.
// All movement is assumed sideways across the frame (the worst case), and photographer and
// persons move in the same direction: walking next to a walking person keeps them sharp, while
// the (static) background smears with the photographer's own speed.

import { circleOfConfusionMm } from './optics';
import type { CameraMotion, ElementId, Motion, Sensor } from './types';

export const MOTIONS: Motion[] = ['frozen', 'still', 'walk', 'run', 'drive'];
/** The photographer's choices, in the order offered: panning sits next to standing (it's done standing). */
export const CAMERA_MOTIONS: CameraMotion[] = ['frozen', 'still', 'pan', 'walk', 'run', 'drive'];

/** Travel speed in m/s. Driving: 50 km/h in town. */
export const MOTION_SPEED_MS: Record<Motion, number> = {
  frozen: 0,
  still: 0,
  walk: 1.4,
  run: 4,
  drive: 14,
};

/** Eye height of the photographer, where the camera is held (m): standing, or seated in a car. */
export const STANDING_EYE_HEIGHT_M = 1.65;
export const SEATED_EYE_HEIGHT_M = 1.22;
export const cameraHeightM = (photographer: CameraMotion) => (photographer === 'drive' ? SEATED_EYE_HEIGHT_M : STANDING_EYE_HEIGHT_M);

/**
 * A person standing still still sways and breathes – a few cm/s in no fixed direction, so it
 * isn't cancelled by the photographer's movement. This is why portraits want ~1/60 s even on a tripod.
 */
export const STILL_SWAY_MS = 0.03;

/** Speed of a person relative to the photographer, across the frame, in m/s. */
export function relativeSpeedMs(subject: Motion, photographer: Motion): number {
  const sway = subject === 'still' ? STILL_SWAY_MS : 0;
  return Math.abs(MOTION_SPEED_MS[subject] - MOTION_SPEED_MS[photographer]) + sway;
}

/**
 * Panning: the photographer stands and turns the camera to follow one moving element, at its angular
 * speed. A skilled pan still wobbles: this share of that turn is left over as smear.
 */
export const PAN_RESIDUAL = 0.03;

interface Placed {
  id: ElementId;
  motion: Motion;
  distanceM: number;
  visible: boolean;
}

/**
 * Whom a pan follows: the autofocus target if it moves, else the moving person nearest the focus
 * distance. Null when nothing visible moves – then panning is just standing.
 */
export function panTarget<T extends Placed>(elements: T[], focusM: number, afTarget: ElementId | null): T | null {
  const moving = elements.filter((e) => e.id !== 'background' && e.visible && MOTION_SPEED_MS[e.motion] > 0);
  const tracked = moving.find((e) => e.id === afTarget);
  if (tracked) return tracked;
  const off = (e: T) => Math.abs(Math.log(e.distanceM / focusM));
  return moving.sort((a, b) => off(a) - off(b))[0] ?? null;
}

/**
 * Speed across the frame (m/s, at the element's distance) while panning after `target`: the camera
 * turns at target speed ÷ target distance, so an element at distance d sweeps past at that rate × d,
 * against its own speed (same direction). The target itself keeps only the pan's wobble; the still
 * background streaks, the farther the more.
 */
export function pannedSpeedMs(el: Placed, target: Placed | null): number {
  if (!target) return relativeSpeedMs(el.motion, 'still');
  const turn = MOTION_SPEED_MS[target.motion] / target.distanceM; // rad/s
  const sway = el.motion === 'still' ? STILL_SWAY_MS : 0;
  return Math.abs(MOTION_SPEED_MS[el.motion] - turn * el.distanceM) + PAN_RESIDUAL * turn * el.distanceM + sway;
}

/** Length of the smear on the sensor in mm: distance travelled during the exposure, times the magnification. */
export function movementBlurMm(speedMs: number, shutterS: number, focalMm: number, distanceM: number): number {
  const distanceMm = distanceM * 1000;
  return (speedMs * shutterS * 1000 * focalMm) / Math.max(distanceMm - focalMm, focalMm);
}

/** Smear relative to the circle of confusion: ≤ 1 counts as sharp, like the defocus blur. */
export function relativeMovementBlur(
  speedMs: number,
  shutterS: number,
  focalMm: number,
  distanceM: number,
  sensor: Sensor,
): number {
  return movementBlurMm(speedMs, shutterS, focalMm, distanceM) / circleOfConfusionMm(sensor);
}

/** Smear as a fraction of the image width (for rendering). */
export function movementBlurFractionOfWidth(
  speedMs: number,
  shutterS: number,
  focalMm: number,
  distanceM: number,
  sensor: Sensor,
): number {
  return movementBlurMm(speedMs, shutterS, focalMm, distanceM) / sensor.widthMm;
}

export type MovementClass = 'sharp' | 'slight' | 'visible' | 'strong';

/** Smear in multiples of the circle of confusion: ≤ 1 sharp, ≤ 2 slightly, ≤ 4 visibly, beyond that strongly smeared. */
export function classifyMovement(relativeBlur: number): MovementClass {
  if (relativeBlur <= 1) return 'sharp';
  if (relativeBlur <= 2) return 'slight';
  if (relativeBlur <= 4) return 'visible';
  return 'strong';
}
