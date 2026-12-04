import { describe, expect, it } from 'vitest';
import type { Derived, DerivedElement } from '../src/model/derive';
import {
  CANCEL_MS,
  cooldownLeftMs,
  exposureSamples,
  idleDelayMs,
  idleMaxMsFrom,
  poseAt,
  requestedWaver,
  WAVE_IDLE_MAX_MS,
  WAVE_COOLDOWN_MS,
  WAVE_IDLE_MIN_MS,
  WAVE_MS,
  WAVE_VARIANTS,
  waveCandidate,
  waveEndMs,
  waveVisible,
} from '../src/ui/sim/wave';

const person = (id: 'person1' | 'person2', frameHeightFraction: number, relativeBlur = 0.2, visible = true, inCar = false) =>
  ({ id, visible, frameHeightFraction, heightFractionPerM: frameHeightFraction / 1.75, relativeBlur, movementBlur: 0, inCar }) as DerivedElement;
const scene = (equivalentFocalMm: number, ...persons: DerivedElement[]) =>
  ({ equivalentFocalMm, elements: [...persons, { id: 'background', visible: true, frameHeightFraction: NaN, relativeBlur: 3 }] }) as unknown as Derived;
const still = { person1: 'still', person2: 'still' } as const;

describe('waveCandidate', () => {
  it('needs a longer lens', () => {
    expect(waveCandidate(scene(85, person('person1', 0.5)), still)).toBeNull();
    expect(waveCandidate(scene(100, person('person1', 0.5)), still)).toBe('person1');
  });

  it('not so close that the waving arm is out of the picture', () => {
    // 1.75 m person: at fraction 1.75 the frame covers exactly 1 m.
    expect(waveCandidate(scene(300, person('person1', 1.75)), still)).toBe('person1');
    expect(waveCandidate(scene(300, person('person1', 1.8)), still)).toBeNull();
    // 161 mm at 2 m: only the face fits.
    expect(waveCandidate(scene(161, person('person1', 6.5)), still)).toBeNull();
  });

  it('needs a person big enough, visible, standing and roughly in focus', () => {
    expect(waveCandidate(scene(300, person('person1', 0.14)), still)).toBeNull();
    expect(waveCandidate(scene(300, person('person1', 0.15)), still)).toBe('person1');
    expect(waveCandidate(scene(300, person('person1', 0.5, 0.2, false)), still)).toBeNull();
    expect(waveCandidate(scene(300, person('person1', 0.5, 2)), still)).toBeNull();
    // Eyes inside the depth of field, like the smile.
    expect(waveCandidate(scene(300, person('person1', 0.5, 1.2)), still)).toBeNull();
  });

  it('still waves when swaying smears the person in a slow exposure', () => {
    const swaying = { ...person('person1', 0.5, 0.5), movementBlur: 3 } as DerivedElement;
    expect(waveCandidate(scene(300, swaying), still)).toBe('person1');
    expect(waveCandidate(scene(300, person('person1', 0.5)), { person1: 'walk', person2: 'still' })).toBeNull();
  });

  it('picks the biggest qualifying person', () => {
    expect(waveCandidate(scene(300, person('person1', 0.4), person('person2', 0.8)), still)).toBe('person2');
    // The bigger one is out of focus: the smaller one waves.
    expect(waveCandidate(scene(300, person('person1', 0.4), person('person2', 0.8, 4)), still)).toBe('person1');
  });
});

describe('requestedWaver (fotosim:wave)', () => {
  it('ignores lens, size and focus: only visible persons who are not driving', () => {
    expect(requestedWaver(scene(24, person('person1', 0.05, 9)))).toBe('person1');
    expect(requestedWaver(scene(24, person('person1', 0.5, 0.2, false)))).toBeNull();
    expect(requestedWaver(scene(24, person('person1', 0.5, 0.2, true, true)))).toBeNull();
  });

  it('takes the named person, else the biggest', () => {
    const d = scene(24, person('person1', 0.4), person('person2', 0.2));
    expect(requestedWaver(d)).toBe('person1');
    expect(requestedWaver(d, 'person2')).toBe('person2');
    expect(requestedWaver(scene(24, person('person1', 0.4), person('person2', 0.2, 0.2, false)), 'person2')).toBeNull();
  });
});

describe('wave poses', () => {
  it('starts and ends at rest', () => {
    for (let variant = 0; variant < WAVE_VARIANTS.length; variant++) {
      const w = { variant, startMs: 1000 };
      expect(poseAt(w, 1000)).toBeNull();
      expect(poseAt(w, 1000 + WAVE_MS / 2)).not.toBeNull();
      expect(poseAt(w, 1000 + WAVE_MS / 2)!.smile).toBe(1); // every wave smiles
      expect(poseAt(w, 1000 + WAVE_MS)).toBeNull();
    }
  });

  it('drops the arm quickly when interrupted', () => {
    const w = { variant: 1, startMs: 0, cancelMs: 1500 };
    expect(poseAt(w, 1500)).not.toBeNull();
    expect(poseAt(w, 1500 + CANCEL_MS)).toBeNull();
    expect(waveEndMs(w)).toBe(1500 + CANCEL_MS);
  });
});

describe('exposureSamples', () => {
  const w = { variant: 0, startMs: 0 };
  const total = (s: { weight: number }[]) => s.reduce((a, b) => a + b.weight, 0);

  it('is a single pose for a short shutter', () => {
    const s = exposureSamples(w, 1000, 1);
    expect(s).toHaveLength(1);
    expect(s[0].pose).toEqual(poseAt(w, 1000));
  });

  it('weights sum to 1, with the time at rest as one sample', () => {
    for (const [now, shutter] of [[1000, 125], [1000, 2000], [WAVE_MS + 500, 4000], [500, 30_000]]) {
      const s = exposureSamples(w, now, shutter);
      expect(total(s)).toBeCloseTo(1, 6);
      expect(s.length).toBeLessThanOrEqual(33);
    }
    // A 30 s exposure that saw the whole wave: the arm is at rest most of the time.
    const long = exposureSamples(w, WAVE_MS + 1, 30_000);
    expect(long[long.length - 1].pose).toBeNull();
    expect(long[long.length - 1].weight).toBeCloseTo(1 - WAVE_MS / 30_000, 3);
  });

  it('keeps showing the trail until the exposure no longer covers the wave', () => {
    expect(waveVisible(w, WAVE_MS + 100, 500)).toBe(true);
    expect(waveVisible(w, WAVE_MS + 600, 500)).toBe(false);
  });
});

describe('idleDelayMs', () => {
  it('rolls between 4 s and 45 s', () => {
    expect(idleDelayMs(0)).toBe(WAVE_IDLE_MIN_MS);
    expect(idleDelayMs(0.999999)).toBeLessThan(WAVE_IDLE_MAX_MS);
    expect(WAVE_IDLE_MIN_MS).toBe(4_000);
    expect(WAVE_IDLE_MAX_MS).toBe(45_000);
  });

  it('takes its upper end from ?waveMaxS=, never below the 4 s minimum', () => {
    expect(idleMaxMsFrom('')).toBe(WAVE_IDLE_MAX_MS);
    expect(idleMaxMsFrom('?waveMaxS=20')).toBe(20_000);
    expect(idleMaxMsFrom('?waveMaxS=1')).toBe(WAVE_IDLE_MIN_MS);
    expect(idleMaxMsFrom('?waveMaxS=abc')).toBe(WAVE_IDLE_MAX_MS);
    expect(idleDelayMs(0.5, 20_000)).toBe(12_000);
  });
});

describe('cooldownLeftMs', () => {
  it('blocks spontaneous waves for 15 minutes after the last one', () => {
    expect(WAVE_COOLDOWN_MS).toBe(15 * 60_000);
    expect(cooldownLeftMs(null, 1e12)).toBe(0);
    expect(cooldownLeftMs(1e12, 1e12 + 60_000)).toBe(WAVE_COOLDOWN_MS - 60_000);
    expect(cooldownLeftMs(1e12, 1e12 + WAVE_COOLDOWN_MS)).toBe(0);
    expect(cooldownLeftMs(1e12, 1e12 + 1000, 0)).toBe(0);
  });

  it('ignores a last wave in the future (clock set back)', () => {
    expect(cooldownLeftMs(1e12 + 5000, 1e12)).toBe(0);
  });
});
