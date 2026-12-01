/**
 * Collision-free running numbers (form serial, student ID, invoice number).
 *
 * Old code read every record and took max + 1, so two people saving at the same
 * moment got the same number. Now each sequence lives in counters/{name} and is
 * bumped inside a Firestore transaction. `floor` is the highest number already
 * used in existing data, so the counter never goes backwards on first use.
 */
import { doc, runTransaction, serverTimestamp, type Transaction } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';

export const COUNTERS_COLLECTION = 'counters';

export function counterRef(name: string) {
  return doc(db, COUNTERS_COLLECTION, name);
}

/** Highest numeric suffix among ids that start with `prefix`. */
export function maxSequence(ids: Array<string | undefined>, prefix: string): number {
  return ids
    .filter((id): id is string => typeof id === 'string' && id.startsWith(prefix))
    .map((id) => parseInt(id.slice(prefix.length), 10))
    .filter((num) => !Number.isNaN(num))
    .reduce((max, num) => Math.max(max, num), 0);
}

function nextLocal(name: string, floor: number): number {
  const key = `an-noor-counter-${name}`;
  let current = 0;
  try {
    current = Number(localStorage.getItem(key)) || 0;
  } catch {
    current = 0;
  }
  const next = Math.max(current, floor) + 1;
  try {
    localStorage.setItem(key, String(next));
  } catch {
    // demo storage unavailable; number is still unique for this call
  }
  return next;
}

/**
 * Read + reserve the next number inside a caller's transaction.
 * Firestore needs every read before any write, so call this before the caller's writes.
 */
export async function reserveSequenceInTx(tx: Transaction, name: string, floor: number): Promise<number> {
  const ref = counterRef(name);
  const snap = await tx.get(ref);
  const current = snap.exists() ? Number(snap.data().value) || 0 : 0;
  const next = Math.max(current, floor) + 1;
  tx.set(ref, { value: next, updatedAt: serverTimestamp() });
  return next;
}

/** Reserve the next number for `name` on its own. */
export async function nextSequence(name: string, floor = 0): Promise<number> {
  if (isDemoLoginEnabled) return nextLocal(name, floor);
  await waitForAuthUser();
  return runTransaction(db, (tx) => reserveSequenceInTx(tx, name, floor));
}

export { nextLocal as nextLocalSequence };
