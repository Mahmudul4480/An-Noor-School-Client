import { doc, runTransaction } from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  DIRECTOR_LOGIN_LIMIT_MESSAGE,
  isDirectorRole,
  readStoredRole,
} from './roles';
import { canClaimDevice, pruneDevices, type SessionDevice } from './sessionSlots';

export { canClaimDevice, pruneDevices };
export type { SessionDevice };

const DEVICE_KEY = 'an-noor-device-id';

export function deviceId(): string {
  const existing = localStorage.getItem(DEVICE_KEY);
  if (existing) return existing;
  const created = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(DEVICE_KEY, created);
  return created;
}

function demoLogin(): boolean {
  return import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';
}

export async function claimDirectorSession(): Promise<void> {
  if (demoLogin() || !isDirectorRole(readStoredRole())) return;
  const user = auth.currentUser;
  if (!user?.email) return;
  const id = deviceId();
  const ref = doc(db, 'sessions', user.uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const raw = (snap.exists() ? snap.data().devices : {}) as Record<string, SessionDevice>;
    const now = Date.now();
    const fresh = pruneDevices(raw || {}, now);
    if (!canClaimDevice(fresh, id)) {
      throw new Error(DIRECTOR_LOGIN_LIMIT_MESSAGE);
    }
    fresh[id] = { heartbeatMs: now, email: user.email!.toLowerCase() };
    tx.set(ref, {
      uid: user.uid,
      email: user.email!.toLowerCase(),
      role: 'director',
      devices: fresh,
      activeCount: Object.keys(fresh).length,
    });
  });
}

export async function releaseDirectorSession(): Promise<void> {
  if (demoLogin() || !isDirectorRole(readStoredRole())) return;
  const user = auth.currentUser;
  if (!user) return;
  const id = localStorage.getItem(DEVICE_KEY);
  if (!id) return;
  const ref = doc(db, 'sessions', user.uid);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const raw = (snap.data().devices || {}) as Record<string, SessionDevice>;
      const fresh = pruneDevices(raw, Date.now());
      delete fresh[id];
      tx.set(ref, {
        uid: user.uid,
        email: (user.email || snap.data().email || '').toLowerCase(),
        role: 'director',
        devices: fresh,
        activeCount: Object.keys(fresh).length,
      });
    });
  } catch {
    // Logging out must still finish if the slot release fails.
  }
}
