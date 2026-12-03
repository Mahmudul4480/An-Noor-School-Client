import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { auth, db } from './firebase';
import { writeActivity } from './activityLog';
import { makeActorStamp } from './actorStamp';
import { bypassApproval } from './approvalGate';
import { omitUndefined } from './utils';

export const CHANGE_COLLECTION = 'changeRequests';

export type ChangeAction =
  | 'inventory.save'
  | 'inventory.restock'
  | 'inventory.adjust'
  | 'inventory.issue'
  | 'inventory.archive'
  | 'inventory.restore'
  | 'inventory.sale_below_price'
  | 'asset.create'
  | 'asset.location'
  | 'asset.revalue'
  | 'asset.depreciate'
  | 'asset.remove';

export interface ChangeRequest {
  id: string;
  action: ChangeAction;
  status: 'pending' | 'approved' | 'rejected';
  summary: string;
  amount?: number;
  payload: Record<string, unknown>;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export async function submitChangeRequest(input: {
  action: ChangeAction;
  summary: string;
  payload: Record<string, unknown>;
  amount?: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user?.uid || !user.email) throw new Error('আবার লগইন করুন, তারপর চেষ্টা করুন');
  const stamp = makeActorStamp();
  const id = `chg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await setDoc(doc(db, CHANGE_COLLECTION, id), omitUndefined({
    id,
    action: input.action,
    status: 'pending',
    summary: input.summary,
    amount: input.amount,
    payload: input.payload,
    actorUid: user.uid,
    actorEmail: user.email.toLowerCase(),
    actorRole: stamp.role,
    createdAt: new Date().toISOString(),
    createdAtServer: serverTimestamp(),
    createdBy: stamp,
  }));
  await writeActivity({
    action: 'create',
    entity: 'changeRequest',
    entityId: id,
    amount: input.amount,
    summary: input.summary,
  });
  return id;
}

export async function fetchPendingChangeRequests(): Promise<ChangeRequest[]> {
  const snapshot = await getDocs(query(collection(db, CHANGE_COLLECTION), where('status', '==', 'pending')));
  return snapshot.docs.map((document) => ({ id: document.id, ...(document.data() as Omit<ChangeRequest, 'id'>) }));
}

async function applyPayload(request: ChangeRequest): Promise<void> {
  const payload = request.payload;
  await bypassApproval(async () => {
    if (request.action.startsWith('inventory.')) {
      const inventory = await import('./inventory');
      if (request.action === 'inventory.save') await inventory.saveInventoryItem(payload as never);
      else if (request.action === 'inventory.restock') await inventory.restockInventoryItem(payload as never);
      else if (request.action === 'inventory.adjust') await inventory.adjustInventoryStock(payload as never);
      else if (request.action === 'inventory.issue') await inventory.issueInventoryStock(payload as never);
      else if (request.action === 'inventory.archive') await inventory.archiveInventoryItem(payload.item as never);
      else if (request.action === 'inventory.restore') await inventory.restoreInventoryItem(payload.item as never);
      else if (request.action === 'inventory.sale_below_price') await inventory.recordInventorySale(payload as never);
      return;
    }
    const assets = await import('./assets');
    if (request.action === 'asset.create') await assets.createAsset(payload as never);
    else if (request.action === 'asset.location') await assets.changeAssetLocation(payload as never);
    else if (request.action === 'asset.revalue') await assets.revalueAsset(payload as never);
    else if (request.action === 'asset.depreciate') await assets.applyAnnualDepreciation(payload as never);
    else if (request.action === 'asset.remove') await assets.removeAsset(payload as never);
  });
}

export async function reviewChangeRequest(params: {
  id: string;
  action: 'approved' | 'rejected';
  note?: string;
}): Promise<void> {
  const ref = doc(db, CHANGE_COLLECTION, params.id);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('অনুরোধটি খুঁজে পাওয়া যায়নি।');
  const request = { id: snap.id, ...(snap.data() as Omit<ChangeRequest, 'id'>) };
  if (request.status !== 'pending') throw new Error('এই অনুরোধ ইতিমধ্যে দেখা হয়েছে।');
  if (params.action === 'approved') await applyPayload(request);
  const stamp = makeActorStamp();
  await updateDoc(ref, omitUndefined({
    status: params.action,
    reviewedBy: stamp.email,
    reviewedAt: new Date().toISOString(),
    reviewNote: params.note,
    approvedBy: params.action === 'approved' ? stamp : undefined,
    updatedBy: stamp,
  }));
  await writeActivity({
    action: params.action === 'approved' ? 'approve' : 'reject',
    entity: 'changeRequest',
    entityId: params.id,
    amount: request.amount,
    summary: request.summary,
  });
}
