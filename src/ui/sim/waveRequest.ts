// Embed API → camera image: the embedding page asks a person to wave (fotosim:wave). The camera image
// registers the handler when it mounts; the embed handler calls it.

import type { ElementId } from '../../model/types';

export type PersonId = Exclude<ElementId, 'background'>;
/** Who waves, or why nobody does. */
export type WaveResult = { person: PersonId } | { error: 'nobody' | 'reducedMotion' | 'noImage' };

let handler: ((person?: PersonId) => WaveResult) | null = null;

export function onWaveRequest(h: (person?: PersonId) => WaveResult): void {
  handler = h;
}

export function requestWave(person?: PersonId): WaveResult {
  return handler ? handler(person) : { error: 'noImage' };
}
