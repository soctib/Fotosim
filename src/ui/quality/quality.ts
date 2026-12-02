// "Wofür reicht das Foto?" – the effective resolution as a budget (how much of what the sensor or
// film can deliver the photo reaches, and what each factor costs), and which screens and prints it
// still looks good on. Pure output of derive().

import { de as t, fill } from '../../data/texts.de';
import type { Derived } from '../../model/derive';
import { OUTPUT_TARGETS, type OutputLimit, type OutputTargetId, type OutputView } from '../../model/outputSize';
import type { ResolutionFactor } from '../../model/resolution';
import { formatAperture } from '../../model/stops';
import { setInfo } from '../../state/actions';
import { rememberFold } from '../../state/persist';
import type { InfoKey, Store } from '../../state/store';
import { formatMp, formatNumber, roundIso } from '../distance';

/** Infobox text per loss (pixels and film are the ceiling, never a loss). */
const LOSS_INFO: Partial<Record<ResolutionFactor, InfoKey>> = {
  diffraction: 'lossDiffraction',
  lens: 'lossLens',
  defocus: 'lossDefocus',
  motion: 'lossMotion',
  shake: 'lossShake',
  processing: 'lossProcessing',
  scanner: 'lossScanner',
};

const SYMBOLS = { sharp: '✓', ok: '~', soft: '✗' } as const;

export function mountQuality(root: HTMLDetailsElement, store: Store): void {
  root.classList.add('quality');
  root.innerHTML = `
    <summary>${t.outputSize.title}</summary>
    <div class="quality-body">
      <div class="quality-detail">
        <h3 class="quality-first">${t.resolution.detailTitle}</h3>
        <p class="quality-headline"><b data-role="mp"></b> ${t.resolution.headlineLabel}</p>
        <p class="quality-reached"><span data-role="reached"></span><small data-role="file"></small></p>
        <p class="quality-because" data-role="because"></p>
        <div data-role="losses-block">
          <h4>${t.resolution.lossesTitle}</h4>
          <ul class="shares" data-role="losses"></ul>
        </div>
        <button type="button" class="quality-noise" data-role="noise">
          <span class="quality-h">${t.noise.title}</span>
          <b data-role="noise-class"></b> <span data-role="noise-iso"></span><small data-role="noise-shows"></small>
        </button>
      </div>
      <div class="quality-output">
        <p class="out-summary" data-role="summary"></p>
        <table class="out-table">
          <thead><tr><th scope="col">${t.outputSize.size}</th><th scope="col">${t.outputSize.close}</th><th scope="col">${t.outputSize.normal}</th><th scope="col">${t.outputSize.need}</th></tr></thead>
          <tbody data-role="rows"></tbody>
        </table>
        <p class="out-note">${t.outputSize.legend}</p>
      </div>
    </div>`;
  rememberFold(root, () => 'quality', () => true);

  const $ = (role: string) => root.querySelector<HTMLElement>(`[data-role="${role}"]`)!;
  // The help box explains whichever half the pointer is on (touch: whichever was tapped).
  const explain = (selector: string, key: 'resolution' | 'output') =>
    root.querySelector(selector)!.addEventListener('pointerenter', () => setInfo(store, key));
  explain('.quality-detail', 'resolution');
  explain('.quality-output', 'output');
  $('losses').addEventListener('click', (e) => {
    const factor = (e.target as Element).closest<HTMLElement>('[data-factor]')?.dataset.factor;
    if (factor) setInfo(store, LOSS_INFO[factor as ResolutionFactor]!);
  });
  $('noise').addEventListener('click', () => setInfo(store, 'noise'));

  let shownLosses = '';
  store.subscribe((_, d) => {
    const r = d.resolution;
    $('mp').textContent = fill(t.resolution.megapixels, { value: formatMp(r.effectiveMp) });
    const nominal = formatMp(r.nominalMp);
    $('reached').textContent = fill(r.base === 'film' ? t.resolution.reachedFilm : t.resolution.reached, {
      pct: Math.round(r.reached * 100),
      ceiling: formatMp(r.ceilingMp),
    });
    $('file').textContent = d.sensor.isFilm
      ? fill(t.resolution.fileFilm, { nominal })
      : d.zoom.factor > 1
        ? fill(t.resolution.fileZoom, { nominal, factor: formatMp(d.zoom.factor) })
        : fill(t.resolution.file, { nominal });
    $('because').textContent = because(d);
    // Rewritten only when it changes, so a tapped row keeps the keyboard focus.
    const list = losses(d);
    if (list !== shownLosses) $('losses').innerHTML = shownLosses = list;
    $('noise-class').textContent = t.noise[d.noise.cls];
    $('noise-class').dataset.cls = d.noise.cls;
    $('noise-iso').textContent = fill(t.noise.equivalentIso, { iso: formatNumber(roundIso(d.noise.equivalentIso)) });
    $('noise-shows').textContent = t.resolution.noiseShows[d.outputSize.noiseShows];
    $('losses-block').hidden = !list;
    $('summary').textContent = summary(d);
    $('rows').innerHTML = rows(d);
  });
}

/** One sentence on the largest loss and what would help. */
function because(d: Derived): string {
  const r = d.resolution;
  const tr = t.resolution;
  const text =
    r.mainLoss === 'diffraction' && d.sensor.phoneCameras
      ? tr.becauseDiffractionPhone
      : r.mainLoss === 'lens' && d.lensCause
        ? d.lensCause === 'design'
          ? tr.becauseLens.design[d.sensor.builtInLens || !d.lens ? 'builtIn' : d.lens.cls]
          : tr.becauseLens[d.lensCause]
        : tr.because[r.mainLoss ?? r.base];
  return fill(text, { aperture: formatAperture(d.settings.aperture), medium: tr.medium[r.base] });
}

/** What each factor costs, as a share of the ceiling (they add up with the share reached, see model/resolution.ts). */
function losses(d: Derived): string {
  return d.resolution.losses
    .filter(({ share }) => share >= 0.02)
    .map(
      ({ factor, share }) =>
        `<li><button type="button" class="share-name" data-factor="${factor}">${t.resolution.factors[factor]}</button><span class="share-bar" style="--share:${(share * 100).toFixed(1)}%"></span><span>${Math.round(share * 100)} %</span></li>`,
    )
    .join('');
}

function summary(d: Derived): string {
  const o = d.outputSize;
  const ts = t.outputSize;
  const which = (limits: OutputLimit[]) => (limits.length > 1 ? 'both' : limits[0]);
  const beyond = which(o.closeLimits);
  const close = o.close
    ? fill(ts.summaryClose[o.close.verdict === 'sharp' ? 'sharp' : 'ok'], { size: ts.targets[o.close.id], beyond: beyond ? ts.beyond[beyond] : '' })
    : fill(ts.summaryClose.none, { flaw: ts.flaw[beyond ?? 'resolution'] });
  const { verdict, limits } = o.normal;
  const normal =
    verdict === 'ok' && which(limits) === 'noise'
      ? ts.summaryNormal.okGrainy
      : fill(ts.summaryNormal[verdict], { flaw: ts.flaw[which(limits) ?? 'resolution'] });
  return `${close} ${normal}`;
}

/** Each screen and print size: verdict up close and at normal distance, and the MP it needs to look sharp. */
function rows(d: Derived): string {
  const ts = t.outputSize;
  const find = (id: OutputTargetId, view: OutputView) => d.outputSize.results.find((x) => x.id === id && x.view === view);
  const cell = (id: OutputTargetId, view: OutputView) => {
    const r = find(id, view);
    if (!r) return '<td class="na">–</td>';
    const label = [ts.verdicts[r.verdict], ...r.limits.map((l) => ts.limitsLong[l])].join(', ');
    const why = r.limits.length ? ` <small>${r.limits.map((l) => ts.limits[l]).join(ts.and)}</small>` : '';
    return `<td class="out-${r.verdict}" title="${label}" aria-label="${label}">${SYMBOLS[r.verdict]}${why}</td>`;
  };
  return OUTPUT_TARGETS.map((target) => {
    const need = (find(target.id, 'close') ?? find(target.id, 'normal'))!.sharpMp;
    return `<tr><th scope="row">${ts.targets[target.id]}</th>${cell(target.id, 'close')}${cell(target.id, 'normal')}<td class="out-need">${fill(t.resolution.megapixels, { value: formatMp(need) })}</td></tr>`;
  }).join('');
}
