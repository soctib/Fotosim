import { describe as group, expect, it } from 'vitest';
import { CONTROLS, PARTS } from '../src/data/manual.de';
import { applyPartial, publicState } from '../src/embed/applyPartial';
import { configSchema, describe, patchSchema } from '../src/embed/describe';
import { invalidLock } from '../src/embed/locks';
import { LOCK_IDS } from '../src/embed/protocol';
import { CONTROL_IDS, invalidShow, PART_IDS } from '../src/embed/visibility';
import { applySimple } from '../src/state/actions';
import { initialState, type AppState } from '../src/state/store';

type Schema = { [k: string]: unknown; properties?: Record<string, Schema>; items?: Schema; enum?: unknown[] };

const full: AppState = { ...initialState, ui: { ...initialState.ui, simple: false } };
const schema = patchSchema() as Schema;
const props = (path: string[]): Record<string, Schema> => {
  let s = schema;
  for (const p of path) s = p === '[]' ? s.items! : s.properties![p];
  return s.properties!;
};

/** A value the schema allows: the first enum entry, else the minimum, else true. */
const sample = (s: Schema): unknown =>
  s.enum ? s.enum[0] : s.type === 'boolean' ? true : ((s.minimum as number | undefined) ?? 1);

group('describe', () => {
  it('has a manual entry for every part and control, and names each in the manual', () => {
    expect(Object.keys(PARTS).sort()).toEqual([...PART_IDS].sort());
    expect(Object.keys(CONTROLS).sort()).toEqual([...CONTROL_IDS].sort());
    const { manual } = describe('test');
    for (const id of [...PART_IDS, ...CONTROL_IDS]) expect(manual).toContain(`(\`${id}\`)`);
  });

  it('names only state fields the schema knows', () => {
    for (const e of [...Object.values(PARTS), ...Object.values(CONTROLS)]) {
      for (const f of e.fields ?? []) {
        const [top, ...rest] = f.replace(/\[\w*\]/, '.[]').split('.');
        const last = rest.pop()!;
        expect(Object.keys(props([top, ...rest])), f).toContain(last);
      }
    }
  });

  it('the schema covers exactly what set accepts', () => {
    const s = publicState(full);
    expect(Object.keys(props(['camera'])).sort()).toEqual([...Object.keys(s.camera), 'equivalentFocalMm'].sort());
    expect(Object.keys(props(['ui'])).sort()).toEqual(Object.keys(s.ui).sort());
    expect(Object.keys(props(['scene'])).sort()).toEqual(Object.keys(s.scene).sort());
    expect(Object.keys(props(['scene', 'elements', '[]'])).sort()).toEqual(Object.keys(s.scene.elements[0]).sort());
  });

  it('every value the schema allows is accepted, and its simplified-mode note is true', () => {
    const simple = applySimple(full);
    const check = (patch: object, p: Schema, name: string) => {
      expect(applyPartial(full, patch), name).toHaveProperty('state');
      const inSimple = applyPartial(simple, patch);
      const allowed = String(p.description).includes('Auch im vereinfachten Modus erlaubt.');
      expect('state' in inSimple, `${name} in simplified mode`).toBe(allowed);
    };
    for (const [k, p] of Object.entries(props(['camera']))) check({ camera: { [k]: sample(p) } }, p, `camera.${k}`);
    for (const [k, p] of Object.entries(props(['ui']))) if (k !== 'simple') check({ ui: { [k]: sample(p) } }, p, `ui.${k}`);
    for (const [k, p] of Object.entries(props(['scene']))) if (k !== 'elements') check({ scene: { [k]: sample(p) } }, p, `scene.${k}`);
    for (const [k, p] of Object.entries(props(['scene', 'elements', '[]']))) {
      if (k !== 'id') check({ scene: { elements: [{ id: 'person1', [k]: sample(p) }] } }, p, `scene.elements.${k}`);
    }
  });

  it('the config schema lists exactly the ids config accepts', () => {
    const c = configSchema() as Schema;
    const show = c.properties!.show;
    expect(Object.keys(c.properties!).sort()).toEqual(['autoWave', 'lock', 'show']);
    expect(Object.keys(show.properties!).sort()).toEqual(['controls', 'parts']);
    expect(show.properties!.parts.items!.enum).toEqual([...PART_IDS]);
    expect(show.properties!.controls.items!.enum).toEqual([...CONTROL_IDS]);
    expect(c.properties!.lock.items!.enum).toEqual([...LOCK_IDS]);
    expect(invalidShow({ parts: show.properties!.parts.items!.enum, controls: show.properties!.controls.items!.enum })).toBeNull();
    expect(invalidLock(c.properties!.lock.items!.enum)).toBeNull();
    expect(describe('t').configSchema).toEqual(c);
  });

  it('is plain JSON and German', () => {
    const d = describe('1.0.0+abc');
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
    expect(d.fotosim).toBe('1.0.0+abc');
    expect(d.manual).toMatch(/^# Fotosim/);
    expect(d.manual).toContain('Fokuslinie');
  });
});
