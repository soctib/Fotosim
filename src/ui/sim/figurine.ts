// The persons in the camera image: a figurine facing the camera, drawn in centimetres with the
// origin at the feet (175 cm tall, eyes at −165 cm). Head, neck, ear outline and hair are based on
// Personas by Draftbit (CC BY 4.0), modified; eyes, nose, mouth and body are our own.
//
// The figure comes in three depth groups – ears, face/body, nose – that the camera image blurs
// separately. Colours are inline and pre-mixed: blend modes do nothing inside a blurred group.

import type { ElementId } from '../../model/types';
import type { Smile } from './smile';
import type { ArmPose, Pose } from './wave';

type PersonId = Exclude<ElementId, 'background'>;

/** The parts of one figure, in cm. `defs` holds its gradients and clip path (ids prefixed per person). */
export interface FigureParts {
  defs: string;
  ears: string;
  body: string;
  nose: string;
}

/** Fine detail (iris texture, nostrils, freckles) only once a centimetre covers this many display pixels. */
const DETAIL_MIN_PX_PER_CM = 3;

// ---------- colours ----------

type Rgb = [number, number, number];
const rgb = (h: string): Rgb => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255) as Rgb;
const hex = (c: number[]) =>
  '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
/** What `mix-blend-mode: overlay` with white (top 1) or black (top 0) at opacity `a` gives on `base`. */
const overlay = (base: string, top: 0 | 1, a: number) =>
  hex(rgb(base).map((b) => b + ((b < 0.5 ? 2 * b * top : 1 - 2 * (1 - b) * (1 - top)) - b) * a));
const shade = (h: string, k: number) => hex(rgb(h).map((v) => v * k));

interface Person {
  skin: string;
  hair: string;
  style: keyof typeof HAIR;
  shirt: string;
  jeans: string;
  shoes: string;
  /** Their car: a colour of its own, so it doesn't merge with the shirt in the window. */
  car: string;
}

/** Skin and hair from the Personas palette; shirts as before (they match the persons' colours in the graph). */
const PEOPLE: Record<PersonId, Person> = {
  person1: { skin: '#e5a07e', hair: '#6c4545', style: 'shortCombover', shirt: '#c2255c', jeans: '#4a6fa5', shoes: '#3a3340', car: '#2f6fb3' },
  person2: { skin: '#b16a5b', hair: '#362c47', style: 'bobCut', shirt: '#7048e8', jeans: '#5b7fb8', shoes: '#5a3a2e', car: '#e3a32a' },
};

function tones(p: Person) {
  return {
    face: overlay(p.skin, 1, 0.36),
    earFold: shade(p.skin, 0.8),
    nose: shade(p.skin, 0.94),
    noseShade: shade(p.skin, 0.8),
    nostril: shade(p.skin, 0.55),
    freckle: shade(p.skin, 0.72),
    noseHighlight: overlay(p.skin, 1, 0.75),
    hairHighlight: overlay(p.hair, 1, 0.26),
    mouth: shade(p.skin, 0.5),
    sleeve: shade(p.shirt, 0.86),
    cuff: shade(p.jeans, 1.18),
  };
}
type Tones = ReturnType<typeof tones>;
const TONES: Record<PersonId, Tones> = { person1: tones(PEOPLE.person1), person2: tones(PEOPLE.person2) };

// ---------- head (Personas 64-unit grid) ----------

/** Head 28 units wide → 23 cm; the Personas eye line (y 28.5) sits at our −165 cm. */
const HEAD_SCALE = 23 / 28;
const HEAD_TRANSFORM = `translate(${(-32 * HEAD_SCALE).toFixed(3)} ${(-165 - 28.5 * HEAD_SCALE).toFixed(3)}) scale(${HEAD_SCALE.toFixed(4)})`;
/**
 * The Personas head outline (head, neck and ear bumps in one shape), split into parts so the ears
 * can blur on their own without clip paths (those cost noticeably at high zoom in WebKit): the ear
 * bumps up to x 18.3 / 45.7, and the face circle plus the neck, which cover the rest of the outline.
 */
const EARS =
  'M18.3 37H18.5a4.5 4.5 0 0 1-.5-8.97V27H18.3Z M45.7 37H45.5a4.5 4.5 0 0 0 .5-8.97V27H45.7Z';
const NECK = 'M37 40V52a5 5 0 0 1-10 0V40Z';
/** The face, a lighter tone than neck and ears. */
const FACE = 'M32 13a14 14 0 0 1 14 14v6a14 14 0 1 1-28 0v-6a14 14 0 0 1 14-14Z';
const EAR_FOLD = 'M17.6 30.2q-1.9 2.3.1 4.9M46.4 30.2q1.9 2.3-.1 4.9';

/** Personas hair shapes (60-unit grid, offset by 2 onto the head); `hi` is the highlight colour. */
const HAIR = {
  shortCombover: (hair: string, hi: string) =>
    `<path d="M40.26 12.63a7.93 7.93 0 0 1 4.6 8.35L44 27c-2.83-1.7-4.7-5.55-5.6-11.56a9.24 9.24 0 0 1-5.7 2.77c-1.82.2-3.39.29-4.7.29-3 0-5.67-.5-8-1.5 0 3.67-1.33 7.17-4 10.5l-.92-8.53A9 9 0 0 1 24.03 9H41c0 1.28-.26 2.51-.74 3.63Z" fill="${hair}"/><path d="M40.26 12.63c.48-1.12.74-2.35.74-3.63H24.03a9 9 0 0 0-8.95 9.97L16 27.5c2.67-3.33 4-6.83 4-10.5 2.33 1 5 1.5 8 1.5 1.31 0 2.88-.1 4.7-.29a9.24 9.24 0 0 0 7.56-5.58ZM44.88 20.84a7.91 7.91 0 0 0-2.42-6.73 9.29 9.29 0 0 1-3.45 4.5c1.04 4.22 2.7 7.01 5 8.39l.85-6.02.02-.14Z" fill="${hi}"/>`,
  bobCut: (hair: string, hi: string) =>
    `<path fill-rule="evenodd" d="M44 26a17.63 17.63 0 0 1-3.35-5.6A32.92 32.92 0 0 1 30 22.04c-4.85 0-9.14-.83-12.9-2.5A13.95 13.95 0 0 0 16 25v1.03c-.73.08-1.42.34-2 .73v-1.38C14 16.33 21.16 9 30 9s16 7.33 16 16.38v1.38a4.47 4.47 0 0 0-2-.73V26Zm-9 20.06v-1.98A14.04 14.04 0 0 0 43.42 35h.08c.93 0 1.78-.28 2.5-.76v6.38c0 .47-.02.95-.06 1.41A34.63 34.63 0 0 1 35 46.06Zm-20.94-4.03A34.63 34.63 0 0 0 25 46.06v-1.98A14.04 14.04 0 0 1 16.58 35h-.08c-.93 0-1.79-.28-2.5-.76v6.38c0 .47.02.95.06 1.41Z" fill="${hair}"/><path d="M30 9c-8.84 0-16 7.33-16 16.38v1.38c.58-.4 1.27-.65 2-.73V25c0-1.94.4-3.8 1.1-5.47a31.35 31.35 0 0 0 12.9 2.5c3.9 0 7.46-.54 10.65-1.62A17.63 17.63 0 0 0 44 26v.03c.73.08 1.42.34 2 .73v-1.38C46 16.33 38.84 9 30 9Z" fill="${hi}"/>`,
};

// ---------- eyes, nose, mouth (cm) ----------

/**
 * One eye at (x, −165 cm). Close up: white, textured iris, pupil, catchlight and lid line – fine
 * detail to judge sharpness by (the catchlight especially). Far away: just white and iris, the
 * same size, so nothing jumps at the threshold. Colours come from CSS (iris per person).
 */
function drawEye(x: number, pxPerCm: number): string {
  const y = -165;
  const irisR = 1.0;
  const white = `<ellipse class="sclera" cx="${x}" cy="${y}" rx="2.3" ry="1.45"/>`;
  if (irisR * pxPerCm < DETAIL_MIN_PX_PER_CM) return `${white}<circle class="iris eye-simple" cx="${x}" cy="${y}" r="${irisR}"/>`;
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return `M${(x + c * 0.5).toFixed(3)},${(y + s * 0.5).toFixed(3)} L${(x + c * 0.92).toFixed(3)},${(y + s * 0.92).toFixed(3)}`;
  }).join(' ');
  return `<g class="eye-detail">
    ${white}
    <circle class="iris" cx="${x}" cy="${y}" r="${irisR}"/>
    <path class="iris-rays" d="${rays}"/>
    <circle class="limbus" cx="${x}" cy="${y}" r="${irisR - 0.04}"/>
    <circle class="pupil" cx="${x}" cy="${y}" r="0.42"/>
    <circle class="catchlight" cx="${x + 0.32}" cy="${y - 0.34}" r="0.19"/>
    <path class="lid" d="M${x - 2.4},${y + 0.15} Q${x},${y - 2.1} ${x + 2.4},${y + 0.15}"/>
  </g>`;
}

const NOSE = 'M0,-165 L-2.4,-158.6 Q0,-157.2 2.4,-158.6 Z';
const FRECKLES: [number, number][] = [[-1.1, -160.4], [-0.5, -161.6], [0.6, -160.9], [1.2, -159.9], [0.1, -162.6], [-1.5, -159.3]];

/** Nose halves meeting on the centre line; the left one lies in shadow. */
const NOSE_LEFT = 'M0,-165 L-2.4,-158.6 Q-1.3,-157.95 0,-157.9 Z';
const NOSE_RIGHT = 'M0,-165 L2.4,-158.6 Q1.3,-157.95 0,-157.9 Z';

/**
 * Gradients and clip the nose needs (cm), ids prefixed with `id`. The fade sits in each half's
 * fill (stop opacity) rather than in a mask over the nose – same look, cheaper inside a blurred group.
 */
function noseDefs(id: string, t: Tones): string {
  const fade = (name: string, color: string) =>
    `<linearGradient id="${id}-nose-${name}" gradientUnits="userSpaceOnUse" x1="0" y1="-157.4" x2="0" y2="-165">
      <stop offset="0.3" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
  return `${fade('lit', t.nose)}${fade('shade', t.noseShade)}
    <clipPath id="${id}-nose-clip"><path d="${NOSE}" transform="translate(0 -0.08)"/></clipPath>`;
}

/**
 * Nose (front view): our triangle with a flat shadow on its left half, the whole nose fading out
 * from the tip up to the bridge so it blends into the face. Close up the tip gets fine detail –
 * highlight, nostrils, freckles – so you can tell whether the tip itself is sharp.
 */
function drawNose(id: string, t: Tones, pxPerCm: number): string {
  const body = `<path d="${NOSE_RIGHT}" fill="url(#${id}-nose-lit)"/><path d="${NOSE_LEFT}" fill="url(#${id}-nose-shade)"/>`;
  if (pxPerCm < DETAIL_MIN_PX_PER_CM) return body;
  // Nostrils: flat, tilted outward, kept inside the nose outline so they never poke out below.
  const nostril = (x: number, a: number) =>
    `<ellipse cx="${x}" cy="-158.32" rx="0.52" ry="0.2" transform="rotate(${a} ${x} -158.32)" fill="${t.nostril}"/>`;
  return `${body}<g clip-path="url(#${id}-nose-clip)">${nostril(-0.95, 16)}${nostril(0.95, -16)}</g>
    ${FRECKLES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.13" fill="${t.freckle}" opacity="0.8"/>`).join('')}
    <ellipse cx="0.6" cy="-159.1" rx="0.42" ry="0.3" fill="${t.noseHighlight}" opacity="0.8"/>`;
}

// ---------- body (cm) ----------

const stroke = (d: string, color: string, width: number) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`;
/** The left half drawn again, mirrored to the right. */
const mirrored = (left: string) => `${left}<g transform="scale(-1 1)">${left}</g>`;

/** T-shirt with rounded shoulders (±19.6 cm) and a neckline that shows the neck. */
const SHIRT =
  'M-4.6,-147 Q0,-140 4.6,-147 C10,-146.6 16.2,-145.4 18.4,-139.5 Q19.6,-136 19.6,-130 L18.8,-90 Q18.8,-85 14.6,-85 L-14.6,-85 Q-18.8,-85 -18.8,-90 L-19.6,-130 Q-19.6,-136 -18.4,-139.5 C-16.2,-145.4 -10,-146.6 -4.6,-147 Z';

/** Jeans with cuffs and sneakers with white soles – behind the shirt. */
function legs(p: Person, t: Tones): string {
  return `<path d="M-15.5,-90 L-14.8,-6 L-3.6,-6 L-0.7,-68 L0.7,-68 L3.6,-6 L14.8,-6 L15.5,-90 Z" fill="${p.jeans}"/>
    ${mirrored(
      `<rect x="-15.2" y="-10.5" width="11.8" height="3.4" rx="0.8" fill="${t.cuff}"/>
      <path d="M-15,-7.5 H-4 Q-2.2,-7.5 -2.2,-5.2 V-2.4 H-18.4 V-3.6 Q-18.4,-7.5 -15,-7.5 Z" fill="${p.shoes}"/>
      <rect x="-18.6" y="-2.6" width="16.6" height="2.6" rx="1" fill="#f4f1ea"/>`,
    )}`;
}

// Posed arms (the wave): shoulder joint, upper arm and forearm lengths in cm, angles in degrees from
// hanging straight down, outward positive. The pose is drawn for the left arm on screen; the right
// one mirrored.
const SHOULDER: [number, number] = [-17, -138.4];
const UPPER_ARM = 22.9;
const FOREARM = 21;
type Pt = [number, number];
const along = (a: number): Pt => [-Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
/** The outward side of a limb pointing along `along(a)`. */
const outward = (a: number): Pt => [-Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)];
const add = (p: Pt, d: Pt, k: number): Pt => [p[0] + d[0] * k, p[1] + d[1] * k];
const mix = (p: Pt, q: Pt, k: number): Pt => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const pt = (p: Pt) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;

/** Bare forearm and hand, short sleeve – at rest the original drawing, so nothing jumps when a wave starts. */
function arm(p: Person, t: Tones, pose: ArmPose | null): string {
  if (!pose) {
    return `${stroke('M-20.3,-124 Q-23.3,-108 -22.2,-95', p.skin, 6.2)}
      <circle cx="-22.1" cy="-91" r="3.6" fill="${p.skin}"/>
      ${stroke('M-17,-138.4 Q-20.4,-130 -21,-121.5', t.sleeve, 9.4)}`;
  }
  const { a1, a2 } = pose;
  const u = along(a1);
  const f = along(a2);
  const upper = (k: number) => add(SHOULDER, u, UPPER_ARM * k);
  const elbow = upper(1);
  const wrist = add(elbow, f, FOREARM);
  const bow = add(add(elbow, f, FOREARM * 0.38), outward(a2), 1.5); // the rest pose's slight outward bow
  const bend = Math.abs(a2 - a1);
  const k = Math.max(0, Math.min(1, (bend - 10) / 50)); // 0: gentle bow, 1: a real elbow
  // Folded far back (the shy wave), the forearm lies in front of the sleeve: drawn last, from the elbow.
  const folded = bend > 110;
  const start = folded ? upper(0.97) : upper(0.62);
  const c1 = mix(mix(start, bow, 2 / 3), elbow, k);
  const c2 = mix(mix(wrist, bow, 2 / 3), elbow, k);
  const hand = add(wrist, f, 4);
  const fore = `${stroke(`M${pt(start)} C${pt(c1)} ${pt(c2)} ${pt(wrist)}`, p.skin, 6.2)}${
    k > 0 ? `<circle cx="${elbow[0].toFixed(2)}" cy="${elbow[1].toFixed(2)}" r="${(3.1 * Math.min(1, k * 1.5)).toFixed(2)}" fill="${p.skin}"/>` : ''
  }<circle cx="${hand[0].toFixed(2)}" cy="${hand[1].toFixed(2)}" r="3.6" fill="${p.skin}"/>`;
  const sleeve = stroke(`M${pt(SHOULDER)} Q${pt(add(upper(0.38), outward(a1), 1.4))} ${pt(upper(0.76))}`, t.sleeve, 9.4);
  return folded ? sleeve + fore : fore + sleeve;
}

/** Both arms (cm, feet at the origin) for a pose; null = at rest. Drawn behind the shirt. */
function arms(p: Person, t: Tones, pose: Pose | null): string {
  return `${arm(p, t, pose?.left ?? null)}<g transform="scale(-1 1)">${arm(p, t, pose?.right ?? null)}</g>`;
}

// Mouths: a curved line from corner L through control U to corner R, so every mouth morphs into every other.
type Mouth = Record<'L' | 'U' | 'R', Pt>;
const MOUTH: Record<'neutral' | 'gentle' | 'curve', Mouth> = {
  neutral: { L: [-3.6, -155.2], U: [0, -154.1], R: [3.6, -155.2] },
  gentle: { L: [-3.8, -155.8], U: [0, -153], R: [3.8, -155.8] },
  curve: { L: [-4.6, -156.7], U: [0, -151.6], R: [4.6, -156.7] },
};

/** The mouth: neutral, or morphed towards a smile. */
function drawMouth(t: Tones, smile: Smile | null): string {
  const k = smile?.amount ?? 0;
  const target = MOUTH[smile ? (smile.variant === 'squint' ? 'curve' : smile.variant) : 'neutral'];
  const [L, U, R] = (['L', 'U', 'R'] as const).map((key) => mix(MOUTH.neutral[key], target[key], k));
  return stroke(`M${pt(L)} Q${pt(U)} ${pt(R)}`, t.mouth, 1.3);
}

/** Closed happy eye ("^") for the squinting smile. */
const squintEye = (x: number) =>
  `<path d="M${x - 2.3},-164.3 Q${x},-166.9 ${x + 2.3},-164.3" fill="none" stroke="#3a2516" stroke-width="0.75" stroke-linecap="round"/>`;

// ---------- the car (cm) ----------
// Side view, driving to the right, origin on the ground below the driver's eyes. The driver looks out
// of the open side window at the camera, so their face shows; the door hides the rest of them.

/** How far the driver sits lower than a standing person: eyes at 165 − 42 = 123 cm, chin above the door. */
const SEATED_DROP_CM = 42;
/** The driver leans back this much (degrees) about the hips; the head stays upright. */
const LEAN_DEG = 8;
const HIP: Pt = [0, -85];
/** A point of the standing figure (cm) → where it lands on the seated, leaning driver (car cm). */
function seated([x, y]: Pt): Pt {
  const a = (-LEAN_DEG * Math.PI) / 180;
  const [dx, dy] = [x - HIP[0], y - HIP[1]];
  return [HIP[0] + dx * Math.cos(a) - dy * Math.sin(a), HIP[1] + dx * Math.sin(a) + dy * Math.cos(a) + SEATED_DROP_CM];
}
/** The driver's body faces the road, seen from the side: this much of its front width. */
const SIDE_ON = 0.55;
const WHEEL_R = 32;
const AXLES = [-118, 150];
/** Body outline, the side windows cut out (even-odd fill), with wheel arches. */
const CAR_BODY =
  'M-196,-22 L-200,-62 Q-200,-90 -178,-94 L-150,-98 L-96,-146 Q-88,-152 -76,-152 L40,-152 Q52,-152 60,-144 L116,-102 L214,-92 Q240,-88 242,-66 L242,-34 Q242,-22 230,-22 L188,-22 A38,38 0 0 0 112,-22 L-80,-22 A38,38 0 0 0 -156,-22 Z ' +
  'M-138,-90 L-136,-100 L-92,-140 L-50,-140 L-50,-90 Z M-40,-90 L-40,-142 L38,-142 Q46,-142 52,-136 L106,-95 L104,-90 Z';
/** The far side of the car seen through the windows: dark interior, a lighter far window. */
const CAR_INSIDE = '<path d="M-150,-84 L-96,-150 L48,-150 L124,-84 Z" fill="#2c3038"/><path d="M-120,-104 L-88,-136 L36,-136 L80,-104 Z" fill="#5f6b78"/>';
/** The driver's seat behind them: backrest leaning back, headrest behind the head. Far side of the car, so it draws with the interior. */
const SEAT =
  '<path d="M-14,-84 L-17,-114 Q-18,-119 -24,-119 L-34,-118 Q-39,-117 -38.5,-112 L-36,-84 Z" fill="#474c55"/>' +
  '<path d="M-24,-119 V-125 M-30,-119 V-125" stroke="#9097a0" stroke-width="1.6"/>' +
  '<rect x="-39" y="-140" width="24" height="16" rx="6" fill="#474c55"/>' +
  '<path d="M-33,-116 L-35.5,-86" stroke="#3a3e46" stroke-width="2" fill="none"/>';

/** Steering wheel ahead of the driver, seen from the side (a tilted ring), top just above the door. */
const WHEEL_AT: [number, number] = [44, -104];

function wheel(x: number): string {
  const spokes = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2;
    return `M${x},${-WHEEL_R} L${(x + Math.cos(a) * 15).toFixed(1)},${(-WHEEL_R + Math.sin(a) * 15).toFixed(1)}`;
  }).join(' ');
  return `<circle cx="${x}" cy="${-WHEEL_R}" r="${WHEEL_R}" fill="#1f2125"/>
    <circle cx="${x}" cy="${-WHEEL_R}" r="18" fill="#b9bec6"/>
    ${stroke(spokes, '#7d838c', 3.2)}
    <circle cx="${x}" cy="${-WHEEL_R}" r="4" fill="#5d636b"/>`;
}

/**
 * The driver's near hand on the steering wheel (about 10 o'clock), the forearm rising from below the
 * door – so they drive while looking at you. The wheel faces the driver: its top leans forward, the
 * column runs down to the dashboard. Drawn over the driver, under the car body.
 */
function steering(p: Person): string {
  const [x, y] = WHEEL_AT;
  const tilt = 22;
  // A point on the rim (wheel coordinates, before the tilt) where the hand grips.
  const a = (tilt * Math.PI) / 180;
  const [gx, gy] = [-4, -6];
  const hx = x + gx * Math.cos(a) - gy * Math.sin(a);
  const hy = y + gx * Math.sin(a) + gy * Math.cos(a);
  // The far (left) arm in a long sleeve, behind the torso, a shade darker: upper arm and forearm lengths (cm) give the elbow, bent downwards.
  const shoulder = seated([19.6 * SIDE_ON, -138.4]);
  const hand: Pt = [hx - 1.5, hy + 1];
  const [l1, l2] = [27, 25];
  const [dx, dy] = [hand[0] - shoulder[0], hand[1] - shoulder[1]];
  const d = Math.min(l1 + l2 - 0.1, Math.hypot(dx, dy));
  const bend = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const dir = Math.atan2(dy, dx) + bend; // + turns towards +y: the elbow hangs below the line
  const elbow: Pt = [shoulder[0] + l1 * Math.cos(dir), shoulder[1] + l1 * Math.sin(dir)];
  const wrist = mix(elbow, hand, 0.86);
  const far = shade(p.shirt, 0.8);
  const arm = `${stroke(`M${pt(shoulder)} L${pt(elbow)} L${pt(wrist)}`, far, 8.6).replace('stroke-linecap="round"', 'stroke-linecap="round" stroke-linejoin="round"')}
    ${stroke(`M${pt(mix(elbow, hand, 0.8))} L${pt(wrist)}`, shade(far, 0.85), 8.6).replace('stroke-linecap="round"', 'stroke-linecap="butt"')}`;
  return `${stroke(`M${x},${y} L${x + 30},${y + 14}`, '#17191c', 4)}
    <ellipse cx="${x}" cy="${y}" rx="4" ry="20" transform="rotate(${tilt} ${x} ${y})" fill="none" stroke="#17191c" stroke-width="4"/>
    ${arm}
    <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="3.8" fill="${p.skin}"/>
    ${stroke(`M${(hx - 3).toFixed(1)},${(hy + 2).toFixed(1)} Q${hx.toFixed(1)},${(hy - 3.5).toFixed(1)} ${(hx + 3.5).toFixed(1)},${(hy + 1).toFixed(1)}`, shade(p.skin, 0.8), 0.8)}`;
}

/** The near (right) arm, a shade lighter than the torso, hanging from the shoulder down behind the door. */
function nearArm(p: Person): string {
  const shoulder = seated([2, -137]);
  const elbow: Pt = [shoulder[0] + 8, shoulder[1] + 28];
  return stroke(`M${pt(shoulder)} L${pt(elbow)}`, shade(p.shirt, 1.14), 8.6);
}

/** The car's body in the person's car colour, drawn over the seated driver. */
function car(p: Person): string {
  const dark = shade(p.car, 0.72);
  return `${AXLES.map(wheel).join('')}
    <path d="${CAR_BODY}" fill="${p.car}" fill-rule="evenodd"/>
    <path d="M-50,-90 V-140 M-40,-90 V-142" stroke="${dark}" stroke-width="3"/>
    <path d="M-80,-30 L112,-30" stroke="${dark}" stroke-width="2"/>
    <path d="M-44,-90 L-46,-30 M108,-98 L110,-30" stroke="${dark}" stroke-width="1.6" fill="none"/>
    <rect x="-34" y="-86" width="18" height="4" rx="2" fill="${dark}"/>
    <rect x="-112" y="-86" width="18" height="4" rx="2" fill="${dark}"/>
    <path d="M100,-104 L118,-112 Q124,-110 122,-102 Z" fill="${dark}"/>
    <path d="M226,-84 Q240,-82 241,-70 L224,-72 Z" fill="#f7f1d0"/>
    <path d="M-199,-84 L-188,-86 L-188,-70 L-200,-70 Z" fill="#b3202a"/>
    <path d="M-200,-26 L-200,-40 M242,-26 L242,-40" stroke="#2a2c30" stroke-width="5"/>`;
}

// ---------- the whole figure ----------

/**
 * Person `id` facing the camera, split into its depth groups. `pxPerCm` is the display scale
 * (after digital zoom), which decides how much fine detail is worth drawing. `pose` (the wave) moves
 * the arms, tilts the head and makes the person smile; with `separateArms` the arms are left out
 * of `body` so the caller can draw them on their own (see `figureArms`). `smile`: the in-focus smile.
 */
/** Where the driver's eyes are (m): sideways from the person's usual place, and height above the ground. */
const DRIVER_EYES = seated([0, -165]);
export const DRIVER_EYES_M = { dx: DRIVER_EYES[0] / 100, height: -DRIVER_EYES[1] / 100 };

export function figure(
  id: PersonId,
  pxPerCm: number,
  pose: Pose | null = null,
  separateArms = false,
  smile: Smile | null = null,
  inCar = false,
): FigureParts {
  const p = PEOPLE[id];
  const t = TONES[id];
  // A wave that smiles keeps the person's own smile, or takes the curve if they had none.
  const waveSmile = pose?.smile ?? 0;
  const face = waveSmile > (smile?.amount ?? 0) ? { variant: smile?.variant ?? 'curve', amount: waveSmile } : smile;
  const squint = face?.variant === 'squint' && face.amount > 0.5;
  const head = (svg: string) => `<g transform="${HEAD_TRANSFORM}">${svg}</g>`;
  // The head tilts about the base of the neck.
  // In a car the head turns back upright against the driver's lean.
  const tilt = (pose?.tilt ?? 0) + (inCar ? LEAN_DEG : 0);
  const tilted = (svg: string) => (tilt ? `<g transform="rotate(${tilt.toFixed(2)} 0 -146)">${svg}</g>` : svg);
  // In a car the driver sits lower, without legs (they'd show under the car), behind the door.
  const seat = (svg: string) => (inCar ? `<g transform="translate(0 ${SEATED_DROP_CM}) rotate(${-LEAN_DEG} ${HIP[0]} ${HIP[1]})">${svg}</g>` : svg);
  return {
    defs: noseDefs(id, t),
    ears: (inCar ? CAR_INSIDE + SEAT : '') + seat(tilted(head(`<path d="${EARS}" fill="${p.skin}"/>${stroke(EAR_FOLD, t.earFold, 0.7)}`))),
    // The driver's body faces the road: seen from the side, much narrower; the head turns to the camera.
    // In a car: wheel and far arm behind the driver's torso, the near arm in front of it, then the car body.
    body: (inCar ? steering(p) : '') + seat(`${inCar ? '' : legs(p, t)}${separateArms || inCar ? '' : arms(p, t, pose)}
      ${tilted(head(`<path d="${NECK}" fill="${p.skin}"/><path d="${FACE}" fill="${t.face}"/>`))}
      <path d="${SHIRT}" fill="${p.shirt}"${inCar ? ` transform="scale(${SIDE_ON} 1)"` : ''}/>
      ${tilted(`${head(`<g transform="translate(2 2)">${HAIR[p.style](p.hair, t.hairHighlight)}</g>`)}
      ${squint ? squintEye(-4.8) + squintEye(4.8) : drawEye(-4.8, pxPerCm) + drawEye(4.8, pxPerCm)}
      ${drawMouth(t, face)}`)}`) + (inCar ? nearArm(p) + car(p) : ''),
    nose: seat(tilted(drawNose(id, t, pxPerCm))),
  };
}

/** Just the arms of person `id` in a pose (cm, feet at the origin) – for the smear of a wave in a long exposure. */
export function figureArms(id: PersonId, pose: Pose | null): string {
  return arms(PEOPLE[id], TONES[id], pose);
}

/** A person's colours for drawings outside the camera image (the graph's profile heads). */
export function personColors(id: PersonId) {
  const { skin, hair, style } = PEOPLE[id];
  const t = TONES[id];
  return { skin, hair, longHair: style === 'bobCut', face: t.face, earFold: t.earFold, nose: t.nose, mouth: t.mouth };
}
