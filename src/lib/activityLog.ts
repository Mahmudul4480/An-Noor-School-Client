import { addDoc, collection, getDocs, query } from 'firebase/firestore';
import { auth, db } from './firebase';
import { makeActorStamp, type ActorStamp } from './actorStamp';
import { formatDateTime, omitUndefined } from './utils';

export const ACTIVITY_COLLECTION = 'activityLogs';

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  actorName?: string;
  action: string;
  entity: string;
  entityId: string;
  amount?: number;
  summary?: string;
  at: string;
  dhaka: string;
}

export async function writeActivity(input: {
  action: string;
  entity: string;
  entityId: string;
  amount?: number;
  summary?: string;
}): Promise<void> {
  if (import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true') return;
  const user = auth.currentUser;
  if (!user?.email || !user.uid) return;
  const stamp: ActorStamp = makeActorStamp();
  await addDoc(collection(db, ACTIVITY_COLLECTION), omitUndefined({
    actorUid: user.uid,
    actorEmail: user.email.toLowerCase(),
    actorRole: stamp.role,
    actorName: stamp.email,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    amount: input.amount,
    summary: input.summary,
    at: stamp.at,
    dhaka: stamp.dhaka || formatDateTime(stamp.at),
  }));
}

export async function fetchActivityLogs(): Promise<ActivityLog[]> {
  if (import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true') return [];
  const snapshot = await getDocs(query(collection(db, ACTIVITY_COLLECTION)));
  return snapshot.docs
    .map((document) => {
      const data = document.data() as Omit<ActivityLog, 'id'>;
      return { ...data, id: document.id, amount: data.amount ?? undefined };
    })
    .sort((a, b) => (b.at || '').localeCompare(a.at || ''));
}
