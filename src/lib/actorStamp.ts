import { getCurrentActor } from './actor';
import { readStoredRole } from './roles';
import { formatDateTime } from './utils';

/** Who did the action. `at` is ISO; `dhaka` is the clock time shown in the UI. */
export interface ActorStamp {
  uid: string;
  email: string;
  role: string;
  at: string;
  dhaka: string;
}

export function makeActorStamp(at: Date = new Date()): ActorStamp {
  const actor = getCurrentActor();
  const iso = at.toISOString();
  return {
    uid: actor.uid,
    email: actor.email,
    role: readStoredRole(),
    at: iso,
    dhaka: formatDateTime(iso),
  };
}

export function actorText(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null) {
    const stamp = value as Partial<ActorStamp> & { label?: string };
    if (stamp.email && stamp.role) return `${stamp.email} (${stamp.role})`;
    return stamp.email || stamp.label || stamp.uid || '';
  }
  return '';
}
