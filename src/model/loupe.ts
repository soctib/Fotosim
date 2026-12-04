/**
 * Loupe for the camera image: at normal display size the circle of confusion is a fraction of a
 * display pixel, so "just sharp", "slightly soft" and fine grain all look the same. The loupe draws
 * every blur, the pixels and the grain as if the photo were shown `factor` times larger (without
 * cropping it, unlike digital zoom), so the circle of confusion becomes LOUPE_COC_PX wide.
 * Exposure is not affected.
 */

/**
 * Circle of confusion on screen with the loupe on, in display pixels: a blur at the limit – which
 * still counts as sharp – looks just crisp, twice that clearly soft.
 */
export const LOUPE_COC_PX = 1.5;
/** Upper bound, so tiny previews don't turn every blur into mush. */
export const MAX_LOUPE = 12;

/**
 * Magnification for the loupe. `cocFractionOfShownWidth` is the circle of confusion as a share of
 * the width of the photo as shown, `displayWidthPx` the camera image's width on screen.
 * Never below 1: on a big screen the blur may already show at normal size.
 */
export function loupeFactor(cocFractionOfShownWidth: number, displayWidthPx: number): number {
  const cocPx = cocFractionOfShownWidth * displayWidthPx;
  if (!(cocPx > 0)) return 1;
  return Math.min(MAX_LOUPE, Math.max(1, LOUPE_COC_PX / cocPx));
}

/** Most the loupe adds to a strong blur (Gaussian sigma, display pixels), so the scene stays recognisable. */
export const LOUPE_MAX_EXTRA_PX = 6;

/**
 * A blur (Gaussian sigma, display pixels) under the loupe: small blurs grow the full `factor`,
 * strong ones gain at most LOUPE_MAX_EXTRA_PX – a background that is already a smudge stays one
 * instead of turning into mush. Strictly increasing, so a blurrier thing always looks blurrier.
 */
export function loupeSigma(sigmaPx: number, factor: number): number {
  const extra = (factor - 1) * sigmaPx;
  return extra > 0 ? sigmaPx + extra / (1 + extra / LOUPE_MAX_EXTRA_PX) : sigmaPx;
}
