// The stable, JSON-only view of derive()'s result that the embed API sends (protocol.ts).
// Pure: no DOM, no state.

import { de as t } from '../data/texts.de';
import type { Derived, DerivedElement, Layer as ModelLayer } from '../model/derive';
import type { ExposureClass as ModelExposureClass } from '../model/exposure';
import type { MovementClass as ModelMovementClass } from '../model/motion';
import { classifyMovement } from '../model/motion';
import type { NoiseClass as ModelNoiseClass } from '../model/noise';
import type { OutputTargetId as ModelOutputTargetId, OutputVerdict as ModelOutputVerdict } from '../model/outputSize';
import type { ResolutionFactor as ModelResolutionFactor } from '../model/resolution';
import type { ShakeClass as ModelShakeClass } from '../model/shake';
import type * as M from '../model/types';
import type * as P from './protocol';

// The protocol's unions are written out by hand (protocol.ts has no imports). These checks fail
// to compile as soon as the model and the protocol disagree, in either direction.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const same = <A, B>(ok: Same<A, B>) => ok;
same<P.SensorId, M.SensorId>(true);
same<P.LensId, M.LensId>(true);
same<P.ScannerId, M.ScannerId>(true);
same<P.Mode, M.Mode>(true);
same<P.ElementId, M.ElementId>(true);
same<P.Motion, M.Motion>(true);
same<P.CameraMotion, M.CameraMotion>(true);
same<P.AutoField, M.AutoField>(true);
same<P.ExposureClass, ModelExposureClass>(true);
same<P.MovementClass, ModelMovementClass>(true);
same<P.ShakeClass, ModelShakeClass>(true);
same<P.NoiseClass, ModelNoiseClass>(true);
same<P.ResolutionFactor, ModelResolutionFactor>(true);
same<P.OutputTargetId, ModelOutputTargetId>(true);
same<P.OutputVerdict, ModelOutputVerdict>(true);
same<P.Layer, ModelLayer>(true);
same<keyof P.CameraSettings, keyof M.CameraSettings>(true);

/** JSON has no Infinity: unbounded values go out as null. */
const finite = (x: number): number | null => (Number.isFinite(x) ? x : null);

function elementView(e: DerivedElement): P.ElementView {
  return {
    id: e.id,
    label: t.elements[e.id],
    visible: e.visible,
    distanceM: e.distanceM,
    focusBlur: e.relativeBlur,
    movementBlur: e.movementBlur,
    movementCls: classifyMovement(e.movementBlur),
    flashShare: e.flashFreeze ? e.flashFreeze.share : null,
    sharp: e.relativeBlur <= 1 && e.movementBlur <= 1,
  };
}

export function publicDerived(d: Derived): P.PublicDerived {
  const s = d.settings;
  const elements = d.elements.map(elementView);
  const subjectEl = d.subject && d.elements.find((e) => e.id === d.subject!.id);
  return {
    effective: {
      aperture: s.aperture,
      shutterS: s.shutterS,
      iso: s.iso,
      focusDistanceM: s.focusDistanceM,
      flashOn: s.flashOn,
      auto: [...d.autoFields],
    },
    exposure: {
      subjectStops: d.exposureOffsetStops,
      cls: d.exposureClass,
      meterStops: d.meterOffsetStops,
      ambientStops: d.ambientOffsetStops,
      sceneEv100: d.sceneEv100,
    },
    film: d.film && { ...d.film },
    subject: subjectEl ? { ...elementView(subjectEl), relativeSpeedMs: subjectEl.relativeSpeedMs } : null,
    elements,
    dof: { nearM: d.dof.nearM, farM: finite(d.dof.farM), totalM: finite(d.dof.totalM) },
    hyperfocalM: d.hyperfocalM,
    shake: { limitS: d.shake.limitS, limitIsS: d.shake.limitIsS, cls: d.shake.cls, blurFactor: d.shake.blurFactor },
    noise: { cls: d.noise.cls, equivalentIso: d.noise.equivalentIso },
    resolution: {
      effectiveMp: d.resolution.effectiveMp,
      nominalMp: d.resolution.nominalMp,
      bottleneck: d.resolution.bottleneck,
      mainLoss: d.resolution.mainLoss,
    },
    outputSize: {
      results: d.outputSize.results.map((r) => ({ id: r.id, view: r.view, verdict: r.verdict, limits: [...r.limits] })),
      close: d.outputSize.close && { ...d.outputSize.close },
      normal: d.outputSize.normal.verdict,
    },
    dynamicRange: { clipped: [...d.dynamicRange.clipped], crushed: [...d.dynamicRange.crushed] },
    flash: d.flash && {
      zone: {
        fill: d.flash.zone.fill,
        tooCloseM: finite(d.flash.zone.tooCloseM),
        maxRangeM: finite(d.flash.zone.maxRangeM),
        slightUnderM: finite(d.flash.zone.slightUnderM),
        strongUnderM: finite(d.flash.zone.strongUnderM),
      },
      powerReductionStops: d.flash.powerReductionStops,
      durationS: d.flash.durationS,
    },
    framing: {
      equivalentFocalMm: d.zoom.equivalentFocalMm,
      angleOfViewDeg: d.angleOfViewDeg,
      digitalZoom: d.zoom.factor,
      cropFactor: d.crop,
      equivalentAperture: d.equivalentAperture,
      minDistanceM: d.minDistanceM,
    },
  };
}
