import type { BuiltInLens, CameraLens, LensClass, LensId } from '../model/types';

// The lenses to choose from on interchangeable-lens cameras: realistic full-frame lenses, named
// generically (texts.de.ts). Other systems get the lens with the same framing (data/prices.ts scales the price).
// Sharpness (bestUm, wideOpenUm) is calibrated per class so a good prime two stops down barely costs a
// 24 MP sensor anything, while a kit zoom wide open clearly does (see tests/resolution.test.ts).
const SHARPNESS: Record<LensClass, { bestUm: number; wideOpenUm: number }> = {
  kit: { bestUm: 3, wideOpenUm: 5 },
  pro: { bestUm: 2.2, wideOpenUm: 3.5 },
  prime: { bestUm: 1.8, wideOpenUm: 5 },
  theoretical: { bestUm: 0, wideOpenUm: 0 },
};

/** Big f/2.8 teles are excellent wide open already. */
const TELE_PRIME = { bestUm: 1.8, wideOpenUm: 2.5 };

const lens = (
  id: LensId,
  cls: LensClass,
  [wideEqMm, teleEqMm]: [number, number],
  [maxApertureWide, maxApertureTele]: [number, number],
  sharpness = SHARPNESS[cls],
): CameraLens => ({ id, cls, wideEqMm, teleEqMm, maxApertureWide, maxApertureTele, ...sharpness });

export const CAMERA_LENSES: Record<LensId, CameraLens> = {
  kit28_70: lens('kit28_70', 'kit', [28, 70], [3.5, 5.6]),
  wide16_35: lens('wide16_35', 'kit', [16, 35], [4, 4]),
  tele70_300: lens('tele70_300', 'kit', [70, 300], [4.5, 5.6]),
  tele100_400: lens('tele100_400', 'kit', [100, 400], [4.5, 5.6]),
  pro14_24: lens('pro14_24', 'pro', [14, 24], [2.8, 2.8]),
  pro24_70: lens('pro24_70', 'pro', [24, 70], [2.8, 2.8]),
  pro70_200: lens('pro70_200', 'pro', [70, 200], [2.8, 2.8]),
  prime20: lens('prime20', 'prime', [20, 20], [1.4, 1.4]),
  prime35: lens('prime35', 'prime', [35, 35], [1.4, 1.4]),
  prime50: lens('prime50', 'prime', [50, 50], [1.4, 1.4]),
  prime85: lens('prime85', 'prime', [85, 85], [1.4, 1.4]),
  prime135: lens('prime135', 'prime', [135, 135], [1.8, 1.8]),
  prime300: lens('prime300', 'prime', [300, 300], [2.8, 2.8], TELE_PRIME),
  prime400: lens('prime400', 'prime', [400, 400], [2.8, 2.8], TELE_PRIME),
  // No such lens exists: the whole range, no blur of its own, free. Simplified mode uses it.
  theoretical: lens('theoretical', 'theoretical', [14, 400], [2.8, 2.8]),
};

/** The compact's built-in zoom. */
export const COMPACT_LENS: BuiltInLens = {
  cls: 'kit', wideEqMm: 14, teleEqMm: 400, maxApertureWide: 3.5, maxApertureTele: 5.6, ...SHARPNESS.kit,
};

/** Groups in the lens list, in order. */
export const LENS_GROUPS: { id: LensClass; lenses: LensId[] }[] = (['kit', 'pro', 'prime', 'theoretical'] as const).map((id) => ({
  id,
  lenses: (Object.keys(CAMERA_LENSES) as LensId[]).filter((l) => CAMERA_LENSES[l].cls === id),
}));

export const LENS_ORDER: LensId[] = LENS_GROUPS.flatMap((g) => g.lenses);

/** Before lenses were explicit there were three lens types; saved states and the embed API still know them. */
export const LEGACY_LENSES: Record<string, LensId[]> = {
  kit: ['kit28_70', 'wide16_35', 'tele70_300', 'tele100_400'],
  fastZoom: ['theoretical'],
  prime: ['prime20', 'prime35', 'prime50', 'prime85', 'prime135', 'prime300', 'prime400'],
};
