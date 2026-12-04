// Guide-number model: full power gives correct exposure at GN · sqrt(ISO/100) / N.
// Light falls off with the inverse square of distance (2 stops per doubling).
// TTL: the camera throttles flash power so the focused subject is exposed correctly,
// down to a minimum power (FLASH_MIN_POWER_STOPS below full).

import { addLightStops } from './exposure';

export const FLASH_MIN_POWER_STOPS = 7; // ≈ 1/128 power

export function flashIdealDistanceM(guideNumber: number, aperture: number, iso: number): number {
  return (guideNumber * Math.sqrt(iso / 100)) / aperture;
}

/** Full-power flash-only exposure offset in stops for an object at `distanceM`. */
export function flashFullOffsetStops(
  guideNumber: number,
  aperture: number,
  iso: number,
  distanceM: number,
): number {
  return 2 * Math.log2(flashIdealDistanceM(guideNumber, aperture, iso) / distanceM);
}

/**
 * TTL power reduction (stops below full, 0…FLASH_MIN_POWER_STOPS) the camera picks so that
 * ambient + flash at the subject is as close to 0 as possible.
 */
export function ttlPowerReductionStops(ambientStops: number, flashFullStops: number): number {
  if (ambientStops >= 0) return FLASH_MIN_POWER_STOPS; // already bright enough
  // Needed flash-only level so that 2^amb + 2^flash = 1
  const needed = Math.log2(1 - 2 ** ambientStops);
  const reduction = flashFullStops - needed;
  return Math.min(FLASH_MIN_POWER_STOPS, Math.max(0, reduction));
}

/**
 * The flash is a short burst: about 1/1000 s at full power, shorter as TTL throttles it (half per
 * stop, as speedlights cut the burst short), down to 1/20000 s.
 */
export const FLASH_FULL_DURATION_S = 1 / 1000;
export const FLASH_MIN_DURATION_S = 1 / 20000;
export function flashDurationS(powerReductionStops: number): number {
  return Math.max(FLASH_MIN_DURATION_S, FLASH_FULL_DURATION_S / 2 ** powerReductionStops);
}

/** Share (0…1) of an object's light that comes from the flash: ambient and flash-only exposure in stops. */
export function flashShare(ambientStops: number, flashOnlyStops: number): number {
  const ambient = 2 ** ambientStops;
  const flash = 2 ** flashOnlyStops;
  return flash / (ambient + flash);
}

/** Below this share of the light the ambient ghost doesn't show; from GHOST_FULL on it counts fully. */
export const GHOST_INVISIBLE = 0.05;
export const GHOST_FULL = 0.25;

/** How much a ghost with this share of the light (0…1) counts: 0 invisible … 1 as blurred as without flash. */
export function ghostVisibility(ambientShare: number): number {
  return Math.min(1, Math.max(0, (ambientShare - GHOST_INVISIBLE) / (GHOST_FULL - GHOST_INVISIBLE)));
}

/**
 * What the flash share means for the picture: no ghost (≤ 5 % ambient), a faint one (< 25 %), a full
 * ghost, or the flash hardly matters (< 25 % of the light): the ambient light dominates, or – at full
 * power – the subject is simply out of the flash's reach.
 */
export type FlashFreezeClass = 'clean' | 'faintGhost' | 'ghost' | 'ambient' | 'outOfReach';
export function classifyFlashFreeze(share: number, powerReductionStops: number): FlashFreezeClass {
  const ambient = 1 - share;
  if (ambient <= GHOST_INVISIBLE) return 'clean';
  if (ambient < GHOST_FULL) return 'faintGhost';
  if (share >= GHOST_FULL) return 'ghost';
  return powerReductionStops <= 0 ? 'outOfReach' : 'ambient';
}

/**
 * Movement blur with flash: the flash's share of the light is frozen by the short burst, the rest
 * (ambient light) smears over the whole shutter time – a ghost as bright as its share. A faint ghost
 * (a few per cent of the light) doesn't show; a strong one makes the picture look smeared as without
 * flash. No flash: share 0, just the ambient smear.
 */
export function flashMovementBlur(share: number, frozenBlur: number, ambientBlur: number): number {
  return Math.max(frozenBlur, ghostVisibility(1 - share) * ambientBlur);
}

/** Exposure of an object lit by ambient light plus flash at the given power reduction. */
export function litOffsetStops(
  ambientStops: number,
  flashFullStops: number,
  powerReductionStops: number,
): number {
  return addLightStops(ambientStops, flashFullStops - powerReductionStops);
}

/** Closer than tooCloseM the subject is over by at least this much even at minimum power. */
export const FLASH_TOO_CLOSE_STOPS = 1;

/** Distances are for ambient + flash together; boundaries the ambient light alone already clears are Infinity. */
export interface FlashZone {
  /**
   * The ambient light alone is enough: TTL fires the flash at minimum power, as fill flash. Then
   * `maxRangeM` is how far it still gives GHOST_FULL of the light, and nothing is underexposed.
   */
  fill: boolean;
  /** Closer than this: overexposed even at minimum power (0: the ambient light alone already is). */
  tooCloseM: number;
  /** Up to here full power is enough for correct exposure (fill: the flash still gives ≥ 25 % of the light). */
  maxRangeM: number;
  /** Farther than this: ≥ 1 stop underexposed. */
  slightUnderM: number;
  /** Farther than this: ≥ 2 stops under, the flash barely matters. */
  strongUnderM: number;
}

/**
 * Where the flash helps, given the ambient exposure of the scene (stops). When the ambient light
 * alone is enough, TTL still fires – at minimum power, as fill flash – and the zone says how far
 * that still counts (`fill`).
 */
export function flashZone(guideNumber: number, aperture: number, iso: number, ambientStops: number): FlashZone {
  const ideal = flashIdealDistanceM(guideNumber, aperture, iso);
  if (ambientStops >= 0) {
    // Flash share GHOST_FULL: flash light = ambient · s/(1 − s), at minimum power.
    const fillFlashStops = ambientStops + Math.log2(GHOST_FULL / (1 - GHOST_FULL)) + FLASH_MIN_POWER_STOPS;
    const over = 2 ** FLASH_TOO_CLOSE_STOPS - 2 ** ambientStops;
    return {
      fill: true,
      tooCloseM: over > 0 ? ideal / 2 ** ((Math.log2(over) + FLASH_MIN_POWER_STOPS) / 2) : 0,
      maxRangeM: ideal / 2 ** (fillFlashStops / 2),
      slightUnderM: Infinity,
      strongUnderM: Infinity,
    };
  }
  // Distance at which ambient + flash (at `powerReduction` below full) reaches `totalStops`.
  const distanceFor = (totalStops: number, powerReduction: number): number => {
    const flashLinear = 2 ** totalStops - 2 ** ambientStops;
    if (flashLinear <= 0) return Infinity; // ambient alone is already brighter than that
    const fullNeeded = Math.log2(flashLinear) + powerReduction;
    return ideal / 2 ** (fullNeeded / 2);
  };
  return {
    fill: false,
    tooCloseM: distanceFor(FLASH_TOO_CLOSE_STOPS, FLASH_MIN_POWER_STOPS),
    maxRangeM: distanceFor(0, 0),
    slightUnderM: distanceFor(-1, 0),
    strongUnderM: distanceFor(-2, 0),
  };
}
