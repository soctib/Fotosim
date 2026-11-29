// Embed API: show only the parts and controls a task needs (protocol.ts, ShowConfig).
// Hidden things get `data-embed-hidden` (CSS: display none). The UI's own `hidden` attributes
// (e.g. the film control on digital bodies) are left alone, so both rules apply together.

import type { ControlId, PartId, ShowConfig } from './protocol';

export const PART_IDS: readonly PartId[] = [
  'title', 'allSettings', 'graph', 'image', 'bars', 'quality', 'scene', 'camera', 'controls', 'infobox', 'costs',
];

/** Each part → the element(s) it hides. */
export const PART_SELECTORS: Record<PartId, string> = {
  title: 'header > div',
  allSettings: 'header .all-settings',
  graph: '#graph',
  image: '#sim',
  bars: '#bars',
  quality: '#quality',
  scene: '#elements',
  camera: '#camera',
  controls: '#controls',
  infobox: '#infobox',
  costs: '#costs',
};

/** Each control → its element(s) in the slider column or the scene panel. */
export const CONTROL_SELECTORS: Record<ControlId, string> = {
  sensor: '#controls [data-info="sensor"]',
  film: '#controls [data-field="film"]',
  scanner: '#controls [data-info="scanner"]',
  mode: '#controls [data-field="mode"]',
  aperture: '#controls [data-field="aperture"]',
  shutter: '#controls [data-field="shutter"]',
  iso: '#controls [data-field="iso"]',
  autoIso: '#controls [data-field="autoiso"]',
  flash: '#controls [data-field="flash"]',
  lens: '#controls [data-info="lens"]',
  focalLength: '#controls [data-field="focal"]',
  digitalZoom: '#controls [data-field="zoom"]',
  stabilized: '#controls [data-field="stabilized"]',
  cameraMotion: '#controls [data-info="cameraMotion"]',
  autofocus: '#controls [data-info="autofocus"]',
  focus: '#controls [data-field="focus"]',
  light: '#elements .scene-light',
  backlight: '#elements .scene-backlight',
  'element:person1': '#elements [data-id="person1"]',
  'element:person2': '#elements [data-id="person2"]',
  'element:background': '#elements [data-id="background"]',
};

export const CONTROL_IDS = Object.keys(CONTROL_SELECTORS) as ControlId[];

/**
 * Containers that disappear once everything in them is hidden, innermost first, so an empty
 * column takes no room. `[container, its children]`.
 */
const CONTAINERS: [string, string][] = [
  ['#camera-panel', '.control'],
  ['#lens-panel', '.control'],
  ['#elements .scene-head', 'label'],
  ['.preview', '#sim, #bars'],
  ['header', ':scope > div, .all-settings'],
  ['.stage', ':scope > *'],
  ['.col-info', ':scope > *'],
];

/** Checks a ShowConfig from another page: the first unknown id, or null. */
export function invalidShow(show: unknown): { reason: 'part' | 'control' | 'field'; field?: string } | null {
  if (show === undefined) return null;
  if (typeof show !== 'object' || show === null || Array.isArray(show)) return { reason: 'field', field: 'show' };
  for (const k of Object.keys(show)) if (k !== 'parts' && k !== 'controls') return { reason: 'field', field: `show.${k}` };
  const { parts, controls } = show as Record<string, unknown>;
  if (parts !== undefined) {
    if (!Array.isArray(parts)) return { reason: 'field', field: 'show.parts' };
    const bad = parts.find((p) => !PART_IDS.includes(p as PartId));
    if (bad !== undefined) return { reason: 'part', field: String(bad) };
  }
  if (controls !== undefined) {
    if (!Array.isArray(controls)) return { reason: 'field', field: 'show.controls' };
    const bad = controls.find((c) => !CONTROL_IDS.includes(c as ControlId));
    if (bad !== undefined) return { reason: 'control', field: String(bad) };
  }
  return null;
}

let current: ShowConfig | undefined;

/** Is this part shown under the current config? (The UI's own rules, e.g. simplified mode, still apply.) */
export function partShown(id: PartId): boolean {
  return !current?.parts || current.parts.includes(id);
}

/** A ShowConfig is active (the embed layout takes over). */
export function showActive(): boolean {
  return current !== undefined;
}

/** Apply a config (undefined = show everything) to the document. */
export function applyShow(root: ParentNode, show: ShowConfig | undefined): void {
  current = show && (show.parts || show.controls) ? show : undefined;
  for (const el of root.querySelectorAll('[data-embed-hidden]')) el.removeAttribute('data-embed-hidden');
  document.body.classList.toggle('embed-show', showActive());
  if (!current) return;

  const hide = (sel: string) => root.querySelectorAll(sel).forEach((el) => el.setAttribute('data-embed-hidden', ''));
  for (const id of PART_IDS) if (!partShown(id)) hide(PART_SELECTORS[id]);
  if (current.controls) for (const id of CONTROL_IDS) if (!current.controls.includes(id)) hide(CONTROL_SELECTORS[id]);

  for (const [container, children] of CONTAINERS) {
    for (const el of root.querySelectorAll(container)) {
      const kids = [...el.querySelectorAll(children)];
      if (kids.length && kids.every((k) => k.closest('[data-embed-hidden]'))) el.setAttribute('data-embed-hidden', '');
    }
  }
}
