// Vertical exposure, noise and movement bars, plus the flash share while the flash is on. Pure output of derive().

import { de as t, fill } from '../../data/texts.de';
import type { Derived } from '../../model/derive';
import { EXPOSURE_SLIGHT, EXPOSURE_STRONG } from '../../model/exposure';
import { GHOST_FULL, GHOST_INVISIBLE } from '../../model/flash';
import { setInfo } from '../../state/actions';
import type { Store } from '../../state/store';
import { formatBurst, formatNumber, percent, roundIso } from '../distance';

/** The exposure bar spans ±3 stops; beyond that the marker sticks to the end. */
const EXPOSURE_RANGE = 3;

/** Movement bar: smear in multiples of the sharpness limit, log scale from ¼× (empty) to 16× (full). */
const MOVEMENT_MIN = 1 / 4;
const MOVEMENT_MAX = 16;
const movementPct = (x: number) =>
  Math.min(100, Math.max(0, (Math.log(x / MOVEMENT_MIN) / Math.log(MOVEMENT_MAX / MOVEMENT_MIN)) * 100));


const signed = (x: number, digits = 1) => {
  const r = Number(x.toFixed(digits));
  return `${r > 0 ? '+' : r < 0 ? '−' : '±'}${formatNumber(Math.abs(r), digits)}`;
};

export function mountBars(root: HTMLElement, store: Store): void {
  root.classList.add('bars');
  const ticks = [-EXPOSURE_STRONG, -EXPOSURE_SLIGHT, 0, EXPOSURE_SLIGHT, EXPOSURE_STRONG];
  const pct = (stops: number) => 50 + (stops / EXPOSURE_RANGE) * 50;
  root.innerHTML = `
    <button type="button" class="bar bar-exposure" data-info="exposure">
      <span class="bar-title">${t.exposure.title}</span>
      <span class="bar-track">
        ${ticks.map((s) => `<span class="bar-tick${s === 0 ? ' zero' : ''}" style="--pos:${pct(s)}%"><span>${s === 0 ? '0' : signed(s, 0)}</span></span>`).join('')}
        <span class="bar-marker"></span>
      </span>
      <span class="bar-value"></span>
      <span class="bar-class"></span>
    </button>
    <button type="button" class="bar bar-noise" data-info="noise">
      <span class="bar-title">${t.noise.title}</span>
      <span class="bar-track"><span class="bar-fill"></span></span>
      <span class="bar-value"></span>
      <span class="bar-class"></span>
    </button>
    <button type="button" class="bar bar-movement" data-info="movement">
      <span class="bar-title">${t.movement.title}</span>
      <span class="bar-track"><span class="bar-fill"></span><span class="bar-limit" style="--pos:${movementPct(1)}%"></span></span>
      <span class="bar-value"></span>
      <span class="bar-class"></span>
    </button>
    <button type="button" class="bar bar-flash" data-info="flashShare" hidden>
      <span class="bar-title">${t.flashBar.title}</span>
      <span class="bar-track"><span class="bar-fill"></span>${[GHOST_FULL, GHOST_INVISIBLE]
        .map((ambient) => `<span class="bar-limit" style="--pos:${(1 - ambient) * 100}%"></span>`)
        .join('')}</span>
      <span class="bar-value"></span>
      <span class="bar-class"></span>
    </button>`;

  const exp = root.querySelector<HTMLElement>('.bar-exposure')!;
  const noise = root.querySelector<HTMLElement>('.bar-noise')!;
  exp.addEventListener('click', () => setInfo(store, 'exposure'));
  noise.addEventListener('click', () => setInfo(store, 'noise'));
  const movement = root.querySelector<HTMLElement>('.bar-movement')!;
  movement.addEventListener('click', () => setInfo(store, 'movement'));
  const flash = root.querySelector<HTMLElement>('.bar-flash')!;
  flash.addEventListener('click', () => setInfo(store, 'flashShare'));

  store.subscribe((_s, d: Derived) => {
    const off = d.exposureOffsetStops;
    const clamped = Math.max(-EXPOSURE_RANGE, Math.min(EXPOSURE_RANGE, off));
    const marker = exp.querySelector<HTMLElement>('.bar-marker')!;
    marker.style.setProperty('--pos', `${pct(clamped)}%`);
    marker.classList.toggle('beyond', clamped !== off);
    exp.dataset.cls = d.exposureClass;
    exp.querySelector('.bar-value')!.textContent = fill(t.exposure.stops, { value: signed(off) });
    exp.querySelector('.bar-class')!.textContent = t.exposure[d.exposureClass];

    noise.dataset.cls = d.noise.cls;
    noise.querySelector<HTMLElement>('.bar-fill')!.style.setProperty('--fill', `${Math.max(2, d.noise.amount * 100)}%`);
    noise.querySelector('.bar-class')!.textContent = t.noise[d.noise.cls];
    noise.querySelector('.bar-value')!.textContent = fill(t.noise.equivalentIso, {
      iso: formatNumber(roundIso(d.noise.equivalentIso)),
    });

    const subj = d.subject;
    movement.dataset.cls = subj?.movementCls ?? 'sharp';
    movement.classList.toggle('empty', !subj);
    const movementFill = movement.querySelector<HTMLElement>('.bar-fill')!;
    movementFill.style.setProperty('--fill', subj ? `${Math.max(2, movementPct(subj.movementBlur))}%` : '0%');
    movement.querySelector('.bar-class')!.textContent = subj ? t.movement[subj.movementCls] : '';
    const kmh = subj ? subj.relativeSpeedMs * 3.6 : 0;
    movement.querySelector('.bar-value')!.textContent = subj
      ? fill(t.movement.value, { name: t.elements[subj.id], speed: formatNumber(kmh, kmh < 1 ? 1 : 0) })
      : t.movement.none;

    // Flash: the subject's share of flash light; the ghost marks at 75 % and 95 %.
    flash.hidden = !d.flash;
    const ff = d.flash && d.subject ? d.elements.find((e) => e.id === d.subject!.id)?.flashFreeze : null;
    flash.dataset.cls = ff?.cls ?? 'clean';
    flash.classList.toggle('empty', !ff);
    flash.querySelector<HTMLElement>('.bar-fill')!.style.setProperty('--fill', ff ? `${Math.max(2, ff.share * 100)}%` : '0%');
    flash.querySelector('.bar-class')!.textContent = ff ? t.flashBar[ff.cls] : '';
    flash.querySelector('.bar-value')!.textContent =
      ff && d.flash ? fill(t.flashBar.value, { share: percent(ff.share), burst: formatBurst(d.flash.durationS) }) : t.flashBar.none;

    // The file's pixel count as the mark the effective value can't pass.
  });
}
