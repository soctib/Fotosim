// Persons smile while their eyes are sharp – a playful "you got it". Each time a person comes into
// focus, one of a few smiles is picked at random; it fades in and out over a moment, so dragging
// the focus across someone doesn't flicker. Rendering only; shared by the camera image and the
// graph's profile heads so both show the same smile. See docs/prototypes/doll-smile.html.

import type { DerivedElement } from '../../model/derive';
import type { ElementId } from '../../model/types';

type PersonId = Exclude<ElementId, 'background'>;

/**
 * The smiles: `gentle` is the figurine's former neutral mouth (slightly upturned), `curve` a wider
 * upturned line, `squint` the curve with closed happy eyes. (An open mouth was tried and dropped:
 * without teeth, at medium size, it reads as a dark hole.)
 */
export type SmileVariant = 'gentle' | 'curve' | 'squint';
export const SMILE_VARIANTS: SmileVariant[] = ['gentle', 'curve', 'squint'];

/**
 * Sharp enough to smile: the person's blur in the photo as a whole (defocus, movement, shake and
 * what softens the whole frame – `photoBlur`) within the circle of confusion. A smile means "this
 * photo of me is sharp", not just "you focused on me".
 */
export const SMILE_MAX_BLUR = 1;
/** Fade between neutral and smile. */
export const SMILE_EASE_MS = 200;

/** Whether a person comes out sharp: in focus, not smeared by movement or shake, not softened by the optics. */
export const eyesSharp = (el: DerivedElement) => el.visible && el.photoBlur <= SMILE_MAX_BLUR;

export interface Smile {
  variant: SmileVariant;
  /** 0 neutral … 1 full smile. */
  amount: number;
}

interface State {
  on: boolean;
  variant: SmileVariant;
  /** Amount when the last change started, and when. */
  from: number;
  startMs: number;
}

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/**
 * The smile state of each person – one per page, shared by the camera image and the graph.
 * `instant()` true skips the fade (reduced motion).
 */
export function createSmiles(instant: () => boolean = () => false) {
  const states = new Map<PersonId, State>();

  const amount = (s: State, now: number) => {
    const k = Math.min(1, Math.max(0, (now - s.startMs) / SMILE_EASE_MS));
    return s.from + ((s.on ? 1 : 0) - s.from) * easeInOut(k);
  };

  return {
    /**
     * Tell whether person `id` is sharp now. A smile starting from neutral gets a fresh random
     * variant. Returns true if this changed anything (the caller then animates the fade).
     */
    update(id: PersonId, on: boolean, now: number, random: () => number = Math.random): boolean {
      const s = states.get(id);
      if (s?.on === on) return false;
      if (!s && !on) return false;
      const from = s ? amount(s, now) : 0;
      const variant = s && from > 0 ? s.variant : SMILE_VARIANTS[Math.floor(random() * SMILE_VARIANTS.length)];
      states.set(id, { on, variant, from, startMs: instant() ? now - SMILE_EASE_MS : now });
      return true;
    },
    /** The smile at `now` (eased), or null when neutral. */
    at(id: PersonId, now: number): Smile | null {
      const s = states.get(id);
      if (!s) return null;
      const a = amount(s, now);
      return a > 0 ? { variant: s.variant, amount: a } : null;
    },
    /** The smile a person is turning towards (no fade: for drawings that don't animate). */
    target(id: PersonId): SmileVariant | null {
      const s = states.get(id);
      return s?.on ? s.variant : null;
    },
    /** Whether the fade is still running at `now`. */
    fading(id: PersonId, now: number): boolean {
      const s = states.get(id);
      return !!s && now - s.startMs < SMILE_EASE_MS;
    },
  };
}

export type Smiles = ReturnType<typeof createSmiles>;

/** The page's smiles. */
export const smiles = createSmiles(
  () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
);
