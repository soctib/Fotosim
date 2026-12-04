// Embed API: the postMessage handler (protocol.ts). Inert unless Fotosim runs in an iframe.

import { applySimple } from '../state/actions';
import { initialState, type AppState, type Store } from '../state/store';
import { applyPartial, publicState } from './applyPartial';
import { applyLocks, invalidLock } from './locks';
import { PROTOCOL_VERSION, type EmbedConfig, type FotosimMessage, type LockId, type ShowConfig, type StateSnapshot } from './protocol';
import { publicDerived } from './publicDerived';
import { applyShow, invalidShow } from './visibility';
import { requestWave, setAutoWave } from '../ui/sim/waveRequest';

/** Quiet time after the user's last change before `state` goes out (ms). */
export const STATE_DEBOUNCE_MS = 300;

export const isEmbedded = (): boolean => {
  try {
    return window.parent !== window;
  } catch {
    return true;
  }
};

/** Where Fotosim starts when embedded (and what `reset` returns to): like a first visit. */
export const embedStartState = (): AppState => applySimple(initialState);

type Send = (msg: FotosimMessage, targetOrigin: string) => void;

export interface EmbedOptions {
  store: Store;
  /** The page's root, for showing/hiding parts. */
  root: ParentNode;
  /** The element whose height is reported. */
  content: HTMLElement;
  version: string;
  /** For tests: where messages go and who counts as the parent. */
  send?: Send;
  parent?: MessageEventSource | null;
  win?: Window;
}

export function mountEmbed(o: EmbedOptions): void {
  const win = o.win ?? window;
  const parent = o.parent ?? win.parent;
  const send: Send = o.send ?? ((msg, origin) => (parent as Window).postMessage(msg, origin));
  const { store } = o;
  const v = PROTOCOL_VERSION;

  let config: EmbedConfig = {};
  const snapshot = (): StateSnapshot => ({
    state: publicState(store.get()),
    derived: publicDerived(store.derived()),
    config: structuredClone(config),
  });

  // Our own changes (set, reset, config) are answered with an ack; only the user's go out as `state`.
  let ours = false;
  const replace = (next: AppState) => {
    ours = true;
    try {
      store.update(() => next);
    } finally {
      ours = false;
    }
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const flushState = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    send({ type: 'fotosim:state', v, ...snapshot() }, '*');
  };
  let first = true;
  store.subscribe(() => {
    if (first || ours) return void (first = false);
    clearTimeout(timer);
    timer = setTimeout(flushState, STATE_DEBOUNCE_MS);
  });
  // A finished drag doesn't need to wait for the debounce.
  win.addEventListener('pointerup', flushState);

  let lastHeight = -1;
  const sendSize = (force = false) => {
    const height = Math.ceil(o.content.getBoundingClientRect().height);
    if (!force && height === lastHeight) return;
    lastHeight = height;
    send({ type: 'fotosim:size', v, height }, '*');
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => sendSize()).observe(o.content);

  win.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== parent) return;
    const msg: unknown = e.data;
    if (typeof msg !== 'object' || msg === null) return;
    const { type, id, ...rest } = msg as Record<string, unknown>;
    if (typeof type !== 'string' || !type.startsWith('fotosim:')) return;
    const origin = e.origin && e.origin !== 'null' ? e.origin : '*';
    const reply = (m: FotosimMessage) => send(id === undefined ? m : ({ ...m, id } as FotosimMessage), origin);
    if (rest.v !== v) return reply({ type: 'fotosim:error', v, reason: 'version' });
    delete rest.v;

    try {
      handle(type, rest, reply);
    } catch (error) {
      // A bug, not a bad request: answer anyway so the page doesn't wait for a reply that never comes.
      console.error('fotosim embed:', error);
      reply({ type: 'fotosim:error', v, reason: 'internal', message: error instanceof Error ? error.message : String(error) });
    }
  });

  function handle(type: string, rest: Record<string, unknown>, reply: (m: FotosimMessage) => void): void {
    switch (type) {
      case 'fotosim:get':
        return reply({ type: 'fotosim:state', v, ...snapshot() });
      case 'fotosim:set': {
        const r = applyPartial(store.get(), rest);
        if ('error' in r) return reply({ type: 'fotosim:error', v, ...r.error });
        replace(r.state);
        return reply({ type: 'fotosim:ack', v, ...snapshot() });
      }
      case 'fotosim:reset':
        replace(embedStartState());
        return reply({ type: 'fotosim:ack', v, ...snapshot() });
      case 'fotosim:config': {
        for (const k of Object.keys(rest)) if (k !== 'show' && k !== 'lock' && k !== 'autoWave') return reply({ type: 'fotosim:error', v, reason: 'field', field: k });
        const bad = invalidShow(rest.show) ?? invalidLock(rest.lock);
        if (bad) return reply({ type: 'fotosim:error', v, ...bad });
        if (rest.autoWave !== undefined && typeof rest.autoWave !== 'boolean') return reply({ type: 'fotosim:error', v, reason: 'field', field: 'autoWave' });
        setAutoWave(rest.autoWave !== false);
        applyShow(o.root, rest.show as ShowConfig | undefined);
        applyLocks(rest.lock as LockId[] | undefined);
        config = structuredClone(rest) as EmbedConfig;
        // Let the UI re-apply rules that depend on what's shown or locked (camera panel, lens panel, mode).
        replace(store.get());
        reply({ type: 'fotosim:ack', v, ...snapshot() });
        return sendSize(true);
      }
      case 'fotosim:wave': {
        for (const k of Object.keys(rest)) if (k !== 'person') return reply({ type: 'fotosim:error', v, reason: 'field', field: k });
        const { person } = rest;
        if (person !== undefined && person !== 'person1' && person !== 'person2') return reply({ type: 'fotosim:error', v, reason: 'field', field: 'person' });
        const r = requestWave(person);
        if ('error' in r) return reply({ type: 'fotosim:error', v, reason: 'wave', message: r.error });
        return reply({ type: 'fotosim:ack', v, ...snapshot() });
      }
    }
  }

  send({ type: 'fotosim:ready', v, version: o.version }, '*');
  sendSize(true);
}
