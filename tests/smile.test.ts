import { describe, expect, it } from 'vitest';
import type { DerivedElement } from '../src/model/derive';
import { createSmiles, eyesSharp, SMILE_EASE_MS, SMILE_VARIANTS } from '../src/ui/sim/smile';

const el = (relativeBlur: number, movementBlur = 0, visible = true) =>
  ({ id: 'person1', visible, relativeBlur, movementBlur }) as DerivedElement;

describe('eyesSharp', () => {
  it('means inside the depth of field, movement included', () => {
    expect(eyesSharp(el(0.9))).toBe(true);
    expect(eyesSharp(el(1.1))).toBe(false);
    expect(eyesSharp(el(0.8, 0.8))).toBe(false); // each alone sharp, together not
    expect(eyesSharp(el(0, 0, false))).toBe(false);
  });
});

describe('smiles', () => {
  it('fades in and out over the ease time', () => {
    const s = createSmiles();
    expect(s.at('person1', 0)).toBeNull();
    expect(s.update('person1', true, 1000, () => 0)).toBe(true);
    expect(s.update('person1', true, 1050)).toBe(false); // no change, no restart
    expect(s.at('person1', 1000)).toBeNull();
    expect(s.at('person1', 1000 + SMILE_EASE_MS / 2)!.amount).toBeCloseTo(0.5, 6);
    expect(s.at('person1', 1000 + SMILE_EASE_MS)).toEqual({ variant: SMILE_VARIANTS[0], amount: 1 });
    expect(s.fading('person1', 1000 + SMILE_EASE_MS - 1)).toBe(true);
    expect(s.fading('person1', 1000 + SMILE_EASE_MS)).toBe(false);
    s.update('person1', false, 2000);
    expect(s.at('person1', 2000 + SMILE_EASE_MS)).toBeNull();
    expect(s.target('person1')).toBeNull();
  });

  it('picks a fresh random smile each time a person comes into focus', () => {
    const s = createSmiles();
    s.update('person2', true, 0, () => 0.99);
    expect(s.target('person2')).toBe(SMILE_VARIANTS[SMILE_VARIANTS.length - 1]);
    s.update('person2', false, 1000);
    s.update('person2', true, 2000, () => 0.5);
    expect(s.target('person2')).toBe(SMILE_VARIANTS[1]);
  });

  it('keeps the smile when focus comes back before it faded out', () => {
    const s = createSmiles();
    s.update('person1', true, 0, () => 0);
    s.update('person1', false, 1000);
    s.update('person1', true, 1000 + SMILE_EASE_MS / 4, () => 0.99);
    expect(s.target('person1')).toBe(SMILE_VARIANTS[0]);
    expect(s.at('person1', 1000 + SMILE_EASE_MS / 4)!.amount).toBeGreaterThan(0.5);
  });
});
