import './style.css';
import { version } from '../package.json';
import { embedStartState, isEmbedded, mountEmbed } from './embed/embed';
import { showActive } from './embed/visibility';
import { de as t } from './data/texts.de';
import { applySimple, setSimple } from './state/actions';
import { loadState, persist, rememberFold, useMemoryStorage } from './state/persist';
import { createStore, initialState } from './state/store';
import { mountBars } from './ui/bars/bars';
import { mountCamera } from './ui/camera/camera';
import { mountControls } from './ui/controls/controls';
import { mountCosts } from './ui/costs/costs';
import { mountElements } from './ui/elements/elements';
import { mountGraph } from './ui/graph/graph';
import { mountInfobox } from './ui/infobox/infobox';
import { mountPreviewSummary } from './ui/previewSummary';
import { mountQuality } from './ui/quality/quality';
import { mountSimResize } from './ui/sim/resize';
import { mountSim } from './ui/sim/sim';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <header>
    <div>
      <h1>${t.appTitle}</h1>
      <p>${t.appSubtitle}</p>
    </div>
    <label class="toggle all-settings"><input type="checkbox" id="c-all-settings"> ${t.allSettings}</label>
  </header>
  <main class="layout">
    <div class="stage">
      <section id="graph"></section>
      <details class="preview" open>
        <summary>${t.sim.group}</summary>
        <div class="preview-body">
          <section id="sim"></section>
          <section id="bars"></section>
        </div>
      </details>
      <details id="quality" open></details>
      <section id="elements"></section>
    </div>
    <section id="camera"></section>
    <aside id="controls"></aside>
    <div class="col-info">
      <details id="infobox" open></details>
      <details id="costs"></details>
    </div>
  </main>`;

const $ = <T extends HTMLElement>(sel: string) => app.querySelector<T>(sel)!;
// First visit opens in simplified mode (beginners see the reduced UI first); later visits restore the last state.
// Embedded in another page (embed API) nothing is read or saved: the page drives the state.
const embedded = isEmbedded();
if (embedded) useMemoryStorage();
// Embedded: no title, and the parent page's background shows through (style.css).
document.documentElement.classList.toggle('embedded', embedded);
const store = createStore(embedded ? embedStartState() : (loadState(initialState) ?? applySimple(initialState)));
if (!embedded) persist(store);
mountSim($('#sim'), store);
mountBars($('#bars'), store);
mountSimResize($('.preview'));
mountGraph($('#graph'), store);
mountPreviewSummary($<HTMLDetailsElement>('.preview'), store);
mountQuality($<HTMLDetailsElement>('#quality'), store);
mountElements($('#elements'), store);
mountControls($('#controls'), store);
mountCamera($('#camera'), store);
mountInfobox($<HTMLDetailsElement>('#infobox'), store);
mountCosts($<HTMLDetailsElement>('#costs'), store);

// Wide layout: while the cost list is folded, the third column has room – move the
// lens panel there (under the infobox). Otherwise it stays under the camera panel.
const wide = window.matchMedia('(min-width: 1400px)');
const costsBox = $<HTMLDetailsElement>('#costs');
const lensPanel = $<HTMLElement>('#lens-panel');
function placeLensPanel(): void {
  // Simplified mode hides the third column's content, so the lens panel stays with the controls.
  // Moves only when the place changes: moving the panel mid-drag would break the drag.
  if (wide.matches && !costsBox.open && !store.get().ui.simple && !showActive()) {
    if (lensPanel.nextElementSibling !== costsBox) costsBox.before(lensPanel);
  } else if (lensPanel.parentElement !== $('#controls')) $('#controls').append(lensPanel);
}
costsBox.addEventListener('toggle', placeLensPanel);
wide.addEventListener('change', placeLensPanel);

// Panels stay folded the way the user left them. Simplified mode forces the camera image open
// (its heading is hidden), which must not overwrite the user's choice for the full view.
rememberFold($<HTMLDetailsElement>('#infobox'), () => 'infobox', () => true);
const previewFold = rememberFold($<HTMLDetailsElement>('.preview'), () => 'preview', () => true, () => !store.get().ui.simple);

// Simplified mode: CSS hides everything but the graph, the camera image and three sliders.
const allSettings = $<HTMLInputElement>('#c-all-settings');
const preview = $<HTMLDetailsElement>('.preview');
allSettings.addEventListener('change', () => setSimple(store, !allSettings.checked));
let wasSimple: boolean | null = null;
store.subscribe((s) => {
  if (s.ui.simple === wasSimple) return;
  wasSimple = s.ui.simple;
  allSettings.checked = !s.ui.simple;
  document.body.classList.toggle('simple', s.ui.simple);
  // Its fold heading is hidden in simplified mode, so the camera image must not stay folded.
  if (s.ui.simple) preview.open = true;
  else previewFold.restore();
  placeLensPanel();
});

// The embed layout keeps the lens panel with the controls (config re-runs the subscribers).
if (embedded) store.subscribe(placeLensPanel);
if (embedded) mountEmbed({ store, root: app, content: document.body, version });
