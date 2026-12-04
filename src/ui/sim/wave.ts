// Easter egg: with a longer lens and a person big enough to see, the person waves at you after a
// while of stillness; the embedding page can also ask for a wave (fotosim:wave). Rendering only – no
// infobox text, no hint. Pure helpers here; the idle timer
// and drawing live in sim.ts, the arm drawing in figurine.ts. See docs/prototypes/doll-wave.html.

import type { Derived } from '../../model/derive';
import type { ElementId, Motion } from '../../model/types';
import { SMILE_MAX_BLUR } from './smile';

type PersonId = Exclude<ElementId, 'background'>;

/** Lens (full-frame equivalent, optical) from which someone far away feels close enough to wave at. */
export const WAVE_MIN_FOCAL_MM = 100;
/** The person has to fill at least this much of the frame height. */
export const WAVE_MIN_FRAME_FRACTION = 0.15;
/**
 * …but not so much that the waving arm is cut off: the frame has to cover at least this much (m) at
 * the person's distance – head and a raised hand around the eyes, which sit at mid-height or above.
 */
export const WAVE_MIN_FRAME_HEIGHT_M = 1;
/** Stillness before a wave: a fresh uniform roll in this range (ms) whenever the timer restarts. */
export const WAVE_IDLE_MIN_MS = 4_000;
export const WAVE_IDLE_MAX_MS = 45_000;
/** After a wave nobody waves on their own for this long (ms) – also across reloads. */
export const WAVE_COOLDOWN_MS = 15 * 60_000;

/** Joint angles of one arm (degrees from hanging straight down, outward positive): upper arm, forearm. */
export interface ArmPose {
  a1: number;
  a2: number;
}

/** A figure's pose: the left/right arm on screen (null = at rest), head tilt (degrees), smile 0…1 (with the arm). */
export interface Pose {
  left: ArmPose | null;
  right: ArmPose | null;
  tilt: number;
  smile: number;
}

interface Variant {
  left: ArmPose;
  swingLeft: ArmPose;
  right?: ArmPose;
  swingRight?: ArmPose;
  /** Swing frequency relative to WAVE_HZ. */
  hz: number;
  tilt?: number;
}

/** The arm at rest (matches the drawn rest arm in figurine.ts within ~0.5 cm). */
export const REST_ARM: ArmPose = { a1: 11.6, a2: 1.6 };

/** The waves picked from at random: both arms overhead, a forearm wave with head tilt, a shy hand-flap. All smile. */
export const WAVE_VARIANTS: Variant[] = [
  {
    left: { a1: 146, a2: 154 }, swingLeft: { a1: 14, a2: 18 },
    right: { a1: 146, a2: 154 }, swingRight: { a1: -14, a2: -18 },
    hz: 0.7,
  },
  { left: { a1: 100, a2: 172 }, swingLeft: { a1: -4, a2: 22 }, hz: 1, tilt: -7 },
  { left: { a1: 22, a2: 156 }, swingLeft: { a1: 2, a2: 12 }, hz: 1.45, tilt: 4 },
];

const RAISE_MS = 450;
const HOLD_MS = 2200;
const LOWER_MS = 600;
/** Arm drop after an interruption. */
export const CANCEL_MS = 250;
const WAVE_HZ = 2.2;
export const WAVE_MS = RAISE_MS + HOLD_MS + LOWER_MS;

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** How far the arm is raised t ms into the wave: 0 rest … 1 up. */
function envelope(t: number): number {
  if (t <= 0 || t >= WAVE_MS) return 0;
  if (t < RAISE_MS) return easeInOut(t / RAISE_MS);
  if (t < RAISE_MS + HOLD_MS) return 1;
  return 1 - easeInOut((t - RAISE_MS - HOLD_MS) / LOWER_MS);
}

/** One wave as it happens: which variant, when it started, and when (if) it was interrupted. */
export interface Wave {
  variant: number;
  startMs: number;
  cancelMs?: number;
  /** Asked for by the embedding page: runs to the end, whatever the user does meanwhile. */
  requested?: boolean;
}

/** When the arm is back at rest for good (ms, same clock as startMs). */
export const waveEndMs = (w: Wave) =>
  w.cancelMs !== undefined ? Math.min(w.cancelMs + CANCEL_MS, w.startMs + WAVE_MS) : w.startMs + WAVE_MS;

/** The pose at time `now`, or null when the arms are at rest. */
export function poseAt(w: Wave, now: number): Pose | null {
  const v = WAVE_VARIANTS[w.variant];
  const t = now - w.startMs;
  let env = envelope(t);
  if (w.cancelMs !== undefined && now > w.cancelMs) {
    const k = Math.min(1, (now - w.cancelMs) / CANCEL_MS);
    env = envelope(w.cancelMs - w.startMs) * (1 - easeInOut(k));
  }
  if (env <= 0) return null;
  const osc = Math.sin((2 * Math.PI * WAVE_HZ * v.hz * t) / 1000);
  const swing = env ** 3 * osc; // barely swings while the arm is low
  const limb = (base: ArmPose | undefined, sw: ArmPose | undefined): ArmPose | null =>
    base
      ? {
          a1: lerp(REST_ARM.a1, base.a1, env) + (sw ? sw.a1 * swing : 0),
          a2: lerp(REST_ARM.a2, base.a2, env) + (sw ? sw.a2 * swing : 0),
        }
      : null;
  return {
    left: limb(v.left, v.swingLeft),
    right: limb(v.right, v.swingRight),
    tilt: (v.tilt ?? 0) * env * (1 + 0.12 * osc),
    smile: env, // nobody waves with a straight face
  };
}

/**
 * The arm poses the shutter sees while it is open from `now − shutterMs` to `now`, with their
 * weights (summing to 1): a long exposure smears the waving arm into a fan. Samples only where the
 * arm moves; the rest of the exposure is one rest-pose sample (pose null).
 */
export function exposureSamples(w: Wave, now: number, shutterMs: number): { pose: Pose | null; weight: number }[] {
  const MIN_SMEAR_MS = 8;
  const STEP_MS = 10;
  const MAX_SAMPLES = 32;
  if (shutterMs < MIN_SMEAR_MS) return [{ pose: poseAt(w, now), weight: 1 }];
  const from = Math.max(now - shutterMs, w.startMs);
  const to = Math.min(now, waveEndMs(w));
  const moving = Math.max(0, to - from);
  const samples: { pose: Pose | null; weight: number }[] = [];
  if (moving > 0) {
    const n = Math.min(MAX_SAMPLES, Math.max(1, Math.ceil(moving / STEP_MS)));
    for (let i = 0; i < n; i++) samples.push({ pose: poseAt(w, from + (moving * (i + 0.5)) / n), weight: moving / shutterMs / n });
  }
  const rest = 1 - moving / shutterMs;
  if (rest > 1e-3) samples.push({ pose: null, weight: rest });
  return samples;
}

/** Whether the wave (including its smear trail in a long exposure) still shows at `now`. */
export const waveVisible = (w: Wave, now: number, shutterMs: number) => now < waveEndMs(w) + shutterMs;

/**
 * Who would wave right now: the biggest standing person that is visible, big enough in the frame and
 * has the eyes inside the depth of field – only with a long lens. Null when nobody qualifies.
 */
export function waveCandidate(d: Derived, motion: Record<PersonId, Motion>): PersonId | null {
  if (d.equivalentFocalMm < WAVE_MIN_FOCAL_MM) return null;
  const ok = d.elements.filter(
    (e): e is typeof e & { id: PersonId } =>
      e.id !== 'background' &&
      e.visible &&
      (motion[e.id] === 'still' || motion[e.id] === 'frozen') &&
      e.frameHeightFraction >= WAVE_MIN_FRAME_FRACTION &&
      1 / e.heightFractionPerM >= WAVE_MIN_FRAME_HEIGHT_M &&
      // Eyes inside the depth of field, like the smile – but swaying in a slow exposure doesn't stop
      // a wave: that is when the arm smears into a fan.
      e.relativeBlur <= SMILE_MAX_BLUR,
  );
  ok.sort((a, b) => b.frameHeightFraction - a.frameHeightFraction);
  return ok[0]?.id ?? null;
}

/**
 * Who waves when the embedding page asks (fotosim:wave): `person` if given, else the biggest one in
 * the frame – no lens, size or focus rules, only visible and not driving (a driver keeps their hands
 * on the wheel). Null when nobody can.
 */
export function requestedWaver(d: Derived, person?: PersonId): PersonId | null {
  const ok = d.elements.filter(
    (e): e is typeof e & { id: PersonId } => e.id !== 'background' && e.visible && !e.inCar && (!person || e.id === person),
  );
  ok.sort((a, b) => b.frameHeightFraction - a.frameHeightFraction);
  return ok[0]?.id ?? null;
}

/**
 * A fresh stillness time to wait before the next wave (ms), from a random number in [0, 1). `maxMs`
 * overrides the upper end (URL parameter, see `idleMaxMsFrom`).
 */
export const idleDelayMs = (random: number, maxMs = WAVE_IDLE_MAX_MS) =>
  WAVE_IDLE_MIN_MS + random * Math.max(0, maxMs - WAVE_IDLE_MIN_MS);

/**
 * How long (ms) until the cooldown after the last wave (epoch ms, null = never) is over; 0 = now.
 * A clock set back (last wave "in the future") doesn't block waving forever.
 */
export function cooldownLeftMs(lastWaveMs: number | null, nowMs: number, cooldownMs = WAVE_COOLDOWN_MS): number {
  if (lastWaveMs === null || lastWaveMs > nowMs) return 0;
  return Math.max(0, lastWaveMs + cooldownMs - nowMs);
}

/** The longest stillness from a URL query (`?waveMaxS=20`, seconds), or the default. */
export function idleMaxMsFrom(search: string): number {
  const s = Number(new URLSearchParams(search).get('waveMaxS'));
  return Number.isFinite(s) && s > 0 ? Math.max(WAVE_IDLE_MIN_MS, s * 1000) : WAVE_IDLE_MAX_MS;
}
