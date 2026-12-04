// Scene panel – what's in front of the camera: the light situation and backlight, and one compact row
// per element (show/hide, movement for persons, distance read + edit, focus on it).

import { LIGHT_PRESETS } from '../../data/lightPresets';
import { de as t } from '../../data/texts.de';
import { isLocked } from '../../embed/locks';
import { MOTIONS } from '../../model/motion';
import type { ElementId, Motion } from '../../model/types';
import {
  MAX_DISTANCE_M,
  MIN_DISTANCE_M,
  focusOn,
  setElementDistance,
  setElementMotion,
  setElementVisible,
  setInfo,
  setBacklight,
  setLight,
} from '../../state/actions';
import type { Store } from '../../state/store';

const IDS: ElementId[] = ['person1', 'person2', 'background'];

const showMeters = (m: number) => String(Math.round(m * 100) / 100);

export function mountElements(root: HTMLElement, store: Store): void {
  root.classList.add('elements');
  root.innerHTML = `
    <h3>${t.controls.sectionScene}</h3>
    <div class="scene-head">
      <label class="scene-light" data-info="light">${t.controls.light}
        <select data-role="light">
          ${LIGHT_PRESETS.map((p) => `<option value="${p.id}">${t.light[p.id as keyof typeof t.light]}</option>`).join('')}
        </select>
      </label>
      <label class="toggle scene-backlight" data-info="backlight"><input type="checkbox" data-role="backlight"> ${t.controls.backlight}</label>
    </div>` + IDS.map(
    (id) => `
    <div class="el-row el-${id}" data-id="${id}">
      <label class="toggle el-name"><input type="checkbox" data-role="visible" aria-label="${t.elements.visible}">
        <span class="swatch"></span>${t.elements[id]}</label>
      ${
        id === 'background'
          ? '<span></span>'
          : `<select class="el-motion" data-role="motion" data-info="motion" aria-label="${t.elements.motion}">
          ${MOTIONS.map((m) => `<option value="${m}">${t.motion.subject[m]}</option>`).join('')}
        </select>`
      }
      <label class="el-distance"><span class="sr-only">${t.elements.distance}</span>
        <input type="number" data-role="distance" min="${MIN_DISTANCE_M}" max="${MAX_DISTANCE_M}" step="0.1" inputmode="decimal"> m</label>
      <button type="button" data-role="focus" aria-label="${t.elements.focusHere}">
        <span class="long">${t.elements.focusHere}</span><span class="short">${t.elements.focusHereShort}</span></button>
    </div>`,
  ).join('');

  const light = root.querySelector<HTMLSelectElement>('[data-role="light"]')!;
  light.addEventListener('change', () => setLight(store, light.value));
  light.addEventListener('pointerdown', () => setInfo(store, 'light'));
  light.addEventListener('focus', () => setInfo(store, 'light'));
  const backlight = root.querySelector<HTMLInputElement>('[data-role="backlight"]')!;
  backlight.addEventListener('change', () => setBacklight(store, backlight.checked));
  const backlightLabel = backlight.closest('label')!;
  backlightLabel.addEventListener('pointerdown', () => setInfo(store, 'backlight'));
  backlight.addEventListener('focus', () => setInfo(store, 'backlight'));

  for (const id of IDS) {
    const row = root.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
    const visible = row.querySelector<HTMLInputElement>('[data-role="visible"]')!;
    const distance = row.querySelector<HTMLInputElement>('[data-role="distance"]')!;
    const focus = row.querySelector<HTMLButtonElement>('[data-role="focus"]')!;

    visible.addEventListener('change', () => setElementVisible(store, id, visible.checked));
    const motion = row.querySelector<HTMLSelectElement>('[data-role="motion"]');
    if (motion) {
      motion.addEventListener('change', () => setElementMotion(store, id, motion.value as Motion));
      motion.addEventListener('pointerdown', () => setInfo(store, 'motion'));
      motion.addEventListener('focus', () => setInfo(store, 'motion'));
    }
    // Apply while typing as soon as the number is valid; out-of-range values are clamped by the action.
    distance.addEventListener('input', () => {
      const m = distance.valueAsNumber;
      if (Number.isFinite(m) && m > 0) setElementDistance(store, id, m);
    });
    // On commit (blur/Enter) show what the store kept: clamped, or unchanged after empty/invalid input.
    distance.addEventListener('change', () => {
      const el = store.get().scene.elements.find((e) => e.id === id);
      if (el) distance.value = showMeters(el.distanceM);
    });
    focus.addEventListener('click', () => {
      focusOn(store, id);
      setInfo(store, 'focus');
    });
  }

  store.subscribe((state, d) => {
    light.value = state.scene.lightPresetId;
    backlight.checked = state.scene.backlight;
    const tracking = d.settings.afTarget !== null;
    for (const el of state.scene.elements) {
      const row = root.querySelector<HTMLElement>(`[data-id="${el.id}"]`)!;
      const distance = row.querySelector<HTMLInputElement>('[data-role="distance"]')!;
      const focus = row.querySelector<HTMLButtonElement>('[data-role="focus"]')!;
      row.querySelector<HTMLInputElement>('[data-role="visible"]')!.checked = el.visible;
      const motion = row.querySelector<HTMLSelectElement>('[data-role="motion"]');
      if (motion) {
        motion.value = el.motion;
        motion.disabled = !el.visible;
      }
      row.classList.toggle('hidden-el', !el.visible);
      // Don't overwrite what the user is typing.
      // The derived distance: at least the lens's near limit.
      const shown = d.elements.find((e) => e.id === el.id)!.distanceM;
      if (document.activeElement !== distance) distance.value = showMeters(shown);
      distance.min = showMeters(d.minDistanceM);
      // The embedding page can fix the distances (lock "positions").
      const fixed = isLocked('positions');
      distance.disabled = !el.visible || fixed;
      distance.title = fixed ? t.controls.positionsLocked : '';
      // Manual focusing is locked while focus tracking is on.
      focus.disabled = !el.visible || tracking;
    }
  });
}
