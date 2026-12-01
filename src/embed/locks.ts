// Embed API: functions the embedding page locks for the user (protocol.ts, LockId). The UI asks
// `isLocked`; config replaces the set each time.

import { LOCK_IDS, type LockId } from './protocol';

let current = new Set<LockId>();

export const isLocked = (id: LockId): boolean => current.has(id);

/** Checks `lock` from a config message: the first problem, or null. */
export function invalidLock(lock: unknown): { reason: 'lock' | 'field'; field?: string } | null {
  if (lock === undefined) return null;
  if (!Array.isArray(lock)) return { reason: 'field', field: 'lock' };
  const bad = lock.find((l) => !LOCK_IDS.includes(l as LockId));
  return bad === undefined ? null : { reason: 'lock', field: String(bad) };
}

export function applyLocks(lock: LockId[] | undefined): void {
  current = new Set(lock ?? []);
}
