import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { getCurrentActor, getCurrentActorLabel } from './actor';
import { provisionLoginAccount, provisionStaffWithReset, type LoginProvisionResult } from './provisionAuth';
import { makeActorStamp } from './actorStamp';
import { writeActivity } from './activityLog';
import { STAFF_MAILBOXES } from './roles';
import { isTeacherMobile, normalizeBdMobile, teacherAuthEmail } from './teacherLogin';
import { omitUndefined, toIsoString } from './utils';
import type { StaffAccessGrant, StaffAccessRole } from '../types';

const ACCESS_COLLECTION = 'staffAccess';
const LOCAL_ACCESS_KEY = 'an-noor-staff-access';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function accessDocId(email: string): string {
  return email.trim().toLowerCase();
}

function normalizeGrant(raw: Partial<StaffAccessGrant>, fallbackId?: string): StaffAccessGrant {
  const email = (raw.email ?? fallbackId ?? '').trim().toLowerCase();
  return {
    id: raw.id || email,
    email,
    name: raw.name?.trim() || email,
    role: (raw.role as StaffAccessRole) || 'accounts',
    status: raw.status === 'revoked' || raw.status === 'pending' || raw.status === 'rejected' || raw.status === 'disabled' ? raw.status : 'active',
    mobile: raw.mobile,
    className: raw.className,
    section: raw.section,
    uid: raw.uid,
    staffId: raw.staffId,
    grantedBy: raw.grantedBy || 'Principal Office',
    grantedByEmail: raw.grantedByEmail,
    grantedAt: toIsoString(raw.grantedAt),
    revokedBy: raw.revokedBy,
    revokedAt: raw.revokedAt ? toIsoString(raw.revokedAt) : undefined,
    note: raw.note,
  };
}

export function peekStaffAccessByEmail(email: string): StaffAccessGrant | null {
  const id = accessDocId(email);
  if (!id) return null;
  const grants = readLocal<StaffAccessGrant[]>(LOCAL_ACCESS_KEY, []);
  const grant = grants.find((item) => accessDocId(item.email) === id || item.id === id);
  return grant ? normalizeGrant(grant) : null;
}

export async function fetchStaffAccessList(): Promise<StaffAccessGrant[]> {
  if (isDemoLoginEnabled) {
    return readLocal<StaffAccessGrant[]>(LOCAL_ACCESS_KEY, [])
      .map((item) => normalizeGrant(item))
      .sort((a, b) => b.grantedAt.localeCompare(a.grantedAt));
  }

  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, ACCESS_COLLECTION)));
  return snapshot.docs
    .map((document) => normalizeGrant(document.data() as StaffAccessGrant, document.id))
    .sort((a, b) => b.grantedAt.localeCompare(a.grantedAt));
}

export async function fetchStaffAccessByEmail(email: string): Promise<StaffAccessGrant | null> {
  const id = accessDocId(email);
  if (!id) return null;

  if (isDemoLoginEnabled) {
    return peekStaffAccessByEmail(id);
  }

  await waitForAuthUser();
  const snapshot = await getDoc(doc(db, ACCESS_COLLECTION, id));
  if (!snapshot.exists()) return null;
  return normalizeGrant(snapshot.data() as StaffAccessGrant, snapshot.id);
}

async function persistGrant(grant: StaffAccessGrant): Promise<void> {
  if (isDemoLoginEnabled) {
    const existing = readLocal<StaffAccessGrant[]>(LOCAL_ACCESS_KEY, []);
    const index = existing.findIndex((item) => accessDocId(item.email) === grant.id || item.id === grant.id);
    if (index >= 0) existing[index] = grant;
    else existing.push(grant);
    writeLocal(LOCAL_ACCESS_KEY, existing);
    return;
  }

  await waitForAuthUser();
  await setDoc(doc(db, ACCESS_COLLECTION, grant.id), omitUndefined({
    ...grant,
    grantedAt: grant.grantedAt,
    updatedAt: serverTimestamp(),
  }), { merge: true });
}

export async function grantAccountsAccess(input: {
  email: string;
  name: string;
  note?: string;
  password?: string;
}): Promise<{ grant: StaffAccessGrant; login: LoginProvisionResult }> {
  const email = accessDocId(input.email);
  if (!email || !email.includes('@')) {
    throw new Error('Valid email address দিন।');
  }

  const name = input.name.trim() || email;
  const actor = getCurrentActor();
  const existing = await fetchStaffAccessByEmail(email);
  const now = new Date().toISOString();
  const login = await provisionLoginAccount(email, input.password);

  const grant: StaffAccessGrant = {
    id: email,
    email,
    name,
    role: 'accounts',
    status: 'active',
    grantedBy: getCurrentActorLabel('Principal Office'),
    grantedByEmail: actor.email || undefined,
    grantedAt: existing?.grantedAt && existing.status === 'active' ? existing.grantedAt : now,
    note: input.note?.trim() || undefined,
  };

  await persistGrant(grant);
  return { grant, login };
}

export async function setAccountsLoginPassword(
  email: string,
  password?: string,
): Promise<LoginProvisionResult> {
  const grant = await fetchStaffAccessByEmail(email);
  if (!grant || grant.status !== 'active') {
    throw new Error('Active Accounts access grant পাওয়া যায়নি।');
  }
  return provisionLoginAccount(grant.email, password);
}

export async function revokeStaffAccess(email: string): Promise<StaffAccessGrant> {
  const existing = await fetchStaffAccessByEmail(email);
  if (!existing) throw new Error('Access grant পাওয়া যায়নি।');
  if (existing.status === 'revoked') throw new Error('Access already revoked.');

  const updated: StaffAccessGrant = {
    ...existing,
    status: 'revoked',
    revokedBy: getCurrentActorLabel('Principal Office'),
    revokedAt: new Date().toISOString(),
  };

  await persistGrant(updated);
  return updated;
}

export async function createStaffMailbox(email: string): Promise<StaffAccessGrant> {
  const mailbox = STAFF_MAILBOXES.find((row) => row.email === accessDocId(email));
  if (!mailbox) throw new Error('এই ইমেইল স্টাফ অ্যাকাউন্টের তালিকায় নেই।');
  const login = await provisionStaffWithReset(mailbox.email);
  const actor = getCurrentActor();
  const stamp = makeActorStamp();
  const existing = await fetchStaffAccessByEmail(mailbox.email);
  const grant: StaffAccessGrant = {
    id: mailbox.email,
    email: mailbox.email,
    name: existing?.name || mailbox.label,
    role: mailbox.role,
    status: 'active',
    grantedBy: getCurrentActorLabel('Principal Office'),
    grantedByEmail: actor.email || undefined,
    grantedAt: existing?.status === 'active' ? existing.grantedAt : new Date().toISOString(),
    uid: login.uid || existing?.uid,
  };
  await persistGrant(grant);
  if (!isDemoLoginEnabled && login.uid) {
    await setDoc(doc(db, 'users', login.uid), omitUndefined({
      role: mailbox.role,
      email: mailbox.email,
      name: grant.name,
      status: 'active',
      createdBy: stamp,
      updatedBy: stamp,
    }), { merge: true });
  }
  await writeActivity({
    action: existing ? 'update' : 'create',
    entity: 'staffAccess',
    entityId: mailbox.email,
    summary: `${mailbox.label} অ্যাকাউন্ট`,
  });
  return grant;
}

export async function createTeacherAccount(input: {
  name: string;
  mobile: string;
  className: string;
  section?: string;
  password: string;
}): Promise<StaffAccessGrant> {
  const name = input.name.trim();
  if (!name) throw new Error('শিক্ষকের নাম লিখুন।');
  if (!isTeacherMobile(input.mobile)) throw new Error('মোবাইল নম্বর ০১ দিয়ে ১১ সংখ্যার হতে হবে।');
  if (!input.className.trim()) throw new Error('ক্লাস বেছে নিন।');
  if (!input.password || input.password.trim().length < 6) throw new Error('পাসওয়ার্ড অন্তত ৬ অক্ষর হতে হবে।');
  const mobile = normalizeBdMobile(input.mobile);
  const email = teacherAuthEmail(mobile);
  const login = await provisionLoginAccount(email, input.password.trim());
  const grant: StaffAccessGrant = {
    id: email,
    email,
    name,
    role: 'teacher',
    status: 'pending',
    mobile,
    className: input.className.trim(),
    section: input.section?.trim() || '',
    uid: login.uid,
    staffId: login.uid,
    grantedBy: getCurrentActorLabel('Manager'),
    grantedByEmail: getCurrentActor().email || undefined,
    grantedAt: new Date().toISOString(),
  };
  await persistGrant(grant);
  // No users/{uid} role until Principal approves. Until then rules do not treat them as a teacher.
  await writeActivity({ action: 'create', entity: 'teacher', entityId: email, summary: name });
  return grant;
}

export async function reviewTeacherAccount(email: string, action: 'approved' | 'rejected', note?: string): Promise<void> {
  const grant = await fetchStaffAccessByEmail(email);
  if (!grant || grant.role !== 'teacher') throw new Error('শিক্ষক অ্যাকাউন্ট পাওয়া যায়নি।');
  const status = action === 'approved' ? 'active' : 'rejected';
  const stamp = makeActorStamp();
  await persistGrant({ ...grant, status, note: note?.trim() || grant.note });
  if (!isDemoLoginEnabled && grant.uid) {
    await setDoc(doc(db, 'users', grant.uid), omitUndefined({
      role: 'teacher',
      status,
      email: grant.email,
      name: grant.name,
      updatedBy: stamp,
      approvedBy: action === 'approved' ? stamp : undefined,
    }), { merge: true });
  }
  if (action === 'approved') {
    const { ensureTeacherStaff } = await import('./staff');
    const staffId = await ensureTeacherStaff({
      email: grant.email,
      name: grant.name,
      mobile: grant.mobile,
      className: grant.className,
      section: grant.section,
      uid: grant.uid,
      grantedBy: getCurrentActorLabel('Principal Office'),
      grantedAt: new Date().toISOString(),
    });
    await persistGrant({ ...grant, status, note: note?.trim() || grant.note, staffId });
  }
  await writeActivity({
    action: action === 'approved' ? 'approve' : 'reject',
    entity: 'teacher',
    entityId: grant.email,
    summary: grant.name,
  });
}

export async function setTeacherEnabled(email: string, enabled: boolean): Promise<StaffAccessGrant> {
  const grant = await fetchStaffAccessByEmail(email);
  if (!grant || grant.role !== 'teacher') throw new Error('শিক্ষক অ্যাকাউন্ট পাওয়া যায়নি।');
  if (grant.status === 'pending' || grant.status === 'rejected') {
    throw new Error('অনুমোদনের আগে অ্যাক্সেস বন্ধ বা চালু করা যায় না।');
  }
  const status = enabled ? 'active' : 'disabled';
  const updated: StaffAccessGrant = {
    ...grant,
    status,
    revokedBy: enabled ? undefined : getCurrentActorLabel('Principal Office'),
    revokedAt: enabled ? undefined : new Date().toISOString(),
  };
  await persistGrant(updated);
  if (!isDemoLoginEnabled && grant.uid) {
    await setDoc(doc(db, 'users', grant.uid), omitUndefined({
      role: 'teacher',
      status,
      email: grant.email,
      name: grant.name,
      updatedBy: makeActorStamp(),
    }), { merge: true });
  }
  await writeActivity({
    action: enabled ? 'enable' : 'disable',
    entity: 'teacher',
    entityId: grant.email,
    summary: grant.name,
  });
  return updated;
}
