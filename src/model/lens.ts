import { CAMERA_LENSES, LEGACY_LENSES } from '../data/cameraLenses';
import { APERTURES } from './stops';
import type { BuiltInLens, LensId, Sensor } from './types';

/** The lens in front of the sensor: the compact's own, else the chosen one. (Phones: see activeSensor().) */
export const activeLens = (sensor: Sensor, lensId: LensId): BuiltInLens => sensor.builtInLens ?? CAMERA_LENSES[lensId];

export const isZoom = (lens: BuiltInLens): boolean => lens.teleEqMm > lens.wideEqMm;

/** How far (log) an equivalent focal length lies outside a lens's range; 0 inside. */
function rangeDistance(lens: BuiltInLens, eqMm: number): number {
  return Math.max(0, Math.log(lens.wideEqMm / eqMm), Math.log(eqMm / lens.teleEqMm));
}

/** First lens that covers the focal length, else the one whose range comes closest. */
export function lensCovering(ids: readonly LensId[], eqMm: number): LensId {
  return ids.reduce((a, b) => (rangeDistance(CAMERA_LENSES[b], eqMm) < rangeDistance(CAMERA_LENSES[a], eqMm) - 1e-9 ? b : a));
}

/** The lens a former lens type ('kit', 'fastZoom', 'prime') stands for at this focal length; lens ids stay. Null: unknown. */
export function resolveLensId(id: unknown, eqMm: number): LensId | null {
  if (typeof id !== 'string') return null;
  if (Object.prototype.hasOwnProperty.call(CAMERA_LENSES, id)) return id as LensId;
  return Object.prototype.hasOwnProperty.call(LEGACY_LENSES, id) ? lensCovering(LEGACY_LENSES[id], eqMm) : null;
}

/** Real lenses that cover the theoretical lens's whole range, f/2.8 as far as zooms go. */
const REAL_ZOOMS: LensId[] = ['pro24_70', 'pro14_24', 'pro70_200', 'tele100_400'];

/** A real zoom for this focal length, in place of the theoretical lens. */
export const realZoomFor = (eqMm: number): LensId => lensCovering(REAL_ZOOMS, eqMm);

/** Widest aperture the lens offers at this equivalent focal length (exact, may be between list values). */
export function lensMaxApertureRaw(lens: BuiltInLens, equivalentFocalMm: number): number {
  const { wideEqMm: w, teleEqMm: t, maxApertureWide: a, maxApertureTele: b } = lens;
  if (equivalentFocalMm <= w || t <= w) return a;
  if (equivalentFocalMm >= t) return b;
  const k = Math.log(equivalentFocalMm / w) / Math.log(t / w);
  return a * (b / a) ** k;
}

/** Widest selectable aperture: the raw value rounded to the next list value that isn't faster. */
export function lensMaxAperture(lens: BuiltInLens, equivalentFocalMm: number): number {
  const raw = lensMaxApertureRaw(lens, equivalentFocalMm);
  return APERTURES.find((n) => n >= raw * 0.98) ?? APERTURES[APERTURES.length - 1];
}
