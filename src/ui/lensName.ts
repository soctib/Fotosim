import { CAMERA_LENSES } from '../data/cameraLenses';
import { de as t, fill } from '../data/texts.de';
import { cropFactor } from '../model/optics';
import type { BuiltInLens, LensId, Sensor } from '../model/types';
import { formatNumber } from './distance';

const mm = (x: number) => formatNumber(x, x < 10 ? 1 : 0);

/** "24–70 mm", "50 mm". */
export function formatFocalRange(lo: number, hi: number): string {
  return `${hi > lo ? `${mm(lo)}–${mm(hi)}` : mm(lo)} mm`;
}

/** A lens's focal range as it reads on a lens for this camera (real mm). */
export function lensRange(lens: BuiltInLens, sensor: Sensor): string {
  const crop = cropFactor(sensor);
  return formatFocalRange(lens.wideEqMm / crop, lens.teleEqMm / crop);
}

/** "16–46 mm f/2.8 (≙ 24–70 mm KB)"; full frame without the equivalent. */
export function lensName(id: LensId, sensor: Sensor): string {
  const lens = CAMERA_LENSES[id];
  const stop = (n: number) => String(n);
  const f = lens.maxApertureWide === lens.maxApertureTele ? stop(lens.maxApertureWide) : `${stop(lens.maxApertureWide)}–${stop(lens.maxApertureTele)}`;
  const name = fill(lens.cls === 'theoretical' ? t.theoreticalLensName : t.lensName, { range: lensRange(lens, sensor), aperture: f });
  if (Math.abs(cropFactor(sensor) - 1) < 0.05) return name;
  return `${name} (≙ ${formatFocalRange(lens.wideEqMm, lens.teleEqMm)} ${t.kb})`;
}
