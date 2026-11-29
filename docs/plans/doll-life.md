# Livelier dolls

**Blocked by:** nothing (builds on the figurine in `ui/sim/figurine.ts`). **Works with:** –

Small touches that also teach something. No physics change; rendering only (`ui/sim/figurine.ts`,
`ui/sim/sim.ts`, graph heads in `ui/graph/graph.ts`). Each item can be done on its own.

**Prototype first.** Prototypes: `docs/prototypes/doll-smile.html`, `doll-side-view.html`, `doll-wave.html`. As with the figurine (`docs/prototypes/doll-redesign.html`), the side
view in stride needs an approved prototype before any code: the figurine has no
side view yet, and the look has to work at every blur level and in the graph's profile heads.

## 1. Smile when in focus – done

Implemented (see SPEC.md, camera image: Smile).

## 2. Side view when moving

Persons that walk or run are drawn from the side, in a stride pose (walking: one leg forward;
running: longer stride, bent arms, leaning forward). Facing the direction of movement. Standing
persons stay front-on.

- Per-part blur changes: in profile, nose, eye and ear sit side by side at almost the same
  distance, so the depth-based part blur mostly disappears – the motion smear is what matters then.
- "Driving": TBD (see open questions).
- Prototype (`doll-side-view.html`) suggests: profile with shaped limbs in one fixed key pose per person, car
  outline for driving. Not picked yet; its open points (facing direction, legs out of frame at long lenses) stand.

## 3. Wave at the long lens – done

Implemented (see SPEC.md, camera image: Wave).

## Open questions

- "Driving" persons: how to draw them – a car or bike outline, or simply the running pose?
