import { classSectionLabel, parseClassSection } from './schoolConstants';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { db, storage } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { getCurrentActor, getCurrentActorLabel } from './actor';
import { provisionLoginAccount } from './provisionAuth';
import { omitUndefined, toIsoString } from './utils';
import { syncTeacherAccessFor } from './teacherAccess';
import { writeActivity } from './activityLog';
import { DUTY_TAG_LABELS } from './teacherTasks';
import { ownStaffLookupIds } from './staffLookup';
import type {
  DutyAssignment,
  DutyKind,
  StaffDocument,
  StaffDocumentKind,
  StaffHireStatus,
  StaffMember,
  StaffTrack,
} from '../types';

export { ownStaffLookupIds };

const STAFF_COLLECTION = 'schoolStaff';
const LOCAL_STAFF_KEY = 'an-noor-school-staff';

export const TEACHER_CATEGORIES = [
  'Teacher',
  'Assistant Teacher',
  'Subject Teacher',
  'Head of Department',
] as const;

export const STAFF_CATEGORIES = [
  'Office Assistant',
  'Clerk',
  'Receptionist',
  'Librarian',
  'Lab Assistant',
  'Nurse',
  'Driver',
  'Transport Helper',
  'Security Guard',
  'Cleaner',
  'Aya',
  'Peon',
  'Cook',
  'Maintenance',
  'Electrician',
  'IT Support',
  'Accounts Assistant',
  'Other',
] as const;

export const ALL_STAFF_CATEGORIES = [...TEACHER_CATEGORIES, ...STAFF_CATEGORIES];

export const DUTY_OPTIONS: { id: DutyKind; label: string; needsClass?: boolean; custom?: boolean }[] = [
  { id: 'class_teacher', label: DUTY_TAG_LABELS.class_teacher, needsClass: true },
  { id: 'subject_teacher', label: DUTY_TAG_LABELS.subject_teacher, needsClass: true },
  { id: 'coordinator', label: DUTY_TAG_LABELS.coordinator, needsClass: true },
  { id: 'exam_incharge', label: DUTY_TAG_LABELS.exam_incharge, needsClass: true },
  { id: 'sports_incharge', label: DUTY_TAG_LABELS.sports_incharge },
  { id: 'cultural_incharge', label: DUTY_TAG_LABELS.cultural_incharge },
  { id: 'discipline_incharge', label: DUTY_TAG_LABELS.discipline_incharge },
  { id: 'library_incharge', label: DUTY_TAG_LABELS.library_incharge },
  { id: 'transport_incharge', label: DUTY_TAG_LABELS.transport_incharge },
  { id: 'office_duty', label: DUTY_TAG_LABELS.office_duty },
  { id: 'maintenance', label: DUTY_TAG_LABELS.maintenance },
  { id: 'other', label: DUTY_TAG_LABELS.other, custom: true },
];

export function trackFromCategory(category: string): StaffTrack {
  return (TEACHER_CATEGORIES as readonly string[]).includes(category) ? 'teacher' : 'staff';
}

export function dutyLabel(kind: DutyKind): string {
  return DUTY_OPTIONS.find((item) => item.id === kind)?.label ?? kind;
}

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

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function normalizeDuty(raw: Partial<DutyAssignment>): DutyAssignment {
  return {
    id: raw.id || generateId('duty'),
    kind: raw.kind || 'other',
    title: raw.title || dutyLabel(raw.kind || 'other'),
    className: raw.className,
    section: raw.section,
    note: raw.note,
    status: raw.status || 'pending',
    requestedBy: raw.requestedBy || 'Accounts Department',
    requestedAt: toIsoString(raw.requestedAt),
    approvedBy: raw.approvedBy,
    approvedAt: raw.approvedAt ? toIsoString(raw.approvedAt) : undefined,
    reviewNote: raw.reviewNote,
  };
}

function normalizeStaff(raw: Partial<StaffMember>, fallbackId?: string): StaffMember {
  const category = raw.category || 'Other';
  return {
    id: raw.id || fallbackId || generateId('emp'),
    employeeId: raw.employeeId || raw.id || fallbackId || '',
    track: raw.track || trackFromCategory(category),
    category,
    designation: raw.designation || category,
    name: raw.name || '',
    email: raw.email,
    phone: raw.phone || '',
    gender: raw.gender,
    dob: raw.dob,
    nid: raw.nid,
    address: raw.address,
    fatherName: raw.fatherName,
    education: raw.education,
    experience: raw.experience,
    joiningDate: raw.joiningDate || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10),
    photoUrl: raw.photoUrl,
    documents: Array.isArray(raw.documents) ? raw.documents : [],
    duties: Array.isArray(raw.duties) ? raw.duties.map((duty) => normalizeDuty(duty)) : [],
    status: raw.status || 'pending_approval',
    createdBy: raw.createdBy || 'Accounts Department',
    createdAt: toIsoString(raw.createdAt),
    reviewedBy: raw.reviewedBy,
    reviewedAt: raw.reviewedAt ? toIsoString(raw.reviewedAt) : undefined,
    reviewNote: raw.reviewNote,
  };
}

export async function fetchStaffMembers(): Promise<StaffMember[]> {
  if (isDemoLoginEnabled) {
    return readLocal<StaffMember[]>(LOCAL_STAFF_KEY, [])
      .map((item) => normalizeStaff(item))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, STAFF_COLLECTION)));
  return snapshot.docs
    .map((document) => normalizeStaff(document.data() as StaffMember, document.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchOnboardedStaff(track?: StaffTrack): Promise<StaffMember[]> {
  const people = await fetchStaffMembers();
  return people.filter((person) => person.status === 'active' && (!track || person.track === track));
}

export async function fetchPendingHires(): Promise<StaffMember[]> {
  const people = await fetchStaffMembers();
  return people.filter((person) => person.status === 'pending_approval');
}

export async function fetchPendingDuties(): Promise<{ person: StaffMember; duty: DutyAssignment }[]> {
  const people = await fetchStaffMembers();
  return people.flatMap((person) =>
    person.duties
      .filter((duty) => duty.status === 'pending')
      .map((duty) => ({ person, duty })),
  );
}

async function persistStaff(person: StaffMember): Promise<void> {
  if (isDemoLoginEnabled) {
    const existing = readLocal<StaffMember[]>(LOCAL_STAFF_KEY, []);
    const index = existing.findIndex((item) => item.id === person.id);
    if (index >= 0) existing[index] = person;
    else existing.push(person);
    writeLocal(LOCAL_STAFF_KEY, existing);
    return;
  }

  await waitForAuthUser();
  await setDoc(doc(db, STAFF_COLLECTION, person.id), omitUndefined({
    ...person,
    updatedAt: serverTimestamp(),
  }), { merge: true });
  // Mirror active class duties into teacherAccess (rules allow Principal/super admin only; others skip).
  await syncTeacherAccessFor(person).catch(() => undefined);
}

async function nextEmployeeId(track: StaffTrack): Promise<string> {
  const people = await fetchStaffMembers();
  const prefix = track === 'teacher' ? 'ANIS-TCH-' : 'ANIS-STF-';
  const max = people
    .map((person) => person.employeeId)
    .filter((id) => id.startsWith(prefix))
    .map((id) => parseInt(id.slice(prefix.length), 10))
    .filter((num) => !Number.isNaN(num))
    .reduce((highest, num) => Math.max(highest, num), 0);
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

export async function uploadStaffFile(
  file: File,
  folder: string,
  ownerId: string,
): Promise<{ url: string; name: string }> {
  if (isDemoLoginEnabled) {
    return { url: await fileToDataUrl(file), name: file.name };
  }

  await waitForAuthUser();
  const path = `staff-docs/${folder}/${ownerId}-${Date.now()}-${file.name}`;
  const ref = storageRef(storage, path);
  await uploadBytes(ref, file);
  return { url: await getDownloadURL(ref), name: file.name };
}

export interface CreateHireInput {
  category: string;
  designation?: string;
  name: string;
  email?: string;
  phone: string;
  gender?: string;
  dob?: string;
  nid?: string;
  address?: string;
  fatherName?: string;
  education?: string;
  experience?: string;
  joiningDate: string;
  photo?: File;
  documents?: { kind: StaffDocumentKind; file: File }[];
  loginPassword?: string;
}

export async function createStaffHire(input: CreateHireInput): Promise<StaffMember> {
  const name = input.name.trim();
  const phone = input.phone.trim();
  if (!name) throw new Error('Name লিখুন।');
  if (!phone) throw new Error('Phone লিখুন।');
  if (!input.category) throw new Error('Staff category select করুন।');

  const track = trackFromCategory(input.category);
  const id = generateId('emp');
  const documents: StaffDocument[] = [];

  let photoUrl: string | undefined;
  if (input.photo) {
    const uploaded = await uploadStaffFile(input.photo, 'photos', id);
    photoUrl = uploaded.url;
  }

  for (const document of input.documents ?? []) {
    const uploaded = await uploadStaffFile(document.file, document.kind, id);
    documents.push({
      id: generateId('doc'),
      kind: document.kind,
      name: uploaded.name,
      url: uploaded.url,
    });
  }

  const person: StaffMember = {
    id,
    employeeId: await nextEmployeeId(track),
    track,
    category: input.category,
    designation: input.designation?.trim() || input.category,
    name,
    email: input.email?.trim().toLowerCase() || undefined,
    phone,
    gender: input.gender,
    dob: input.dob,
    nid: input.nid?.trim() || undefined,
    address: input.address?.trim() || undefined,
    fatherName: input.fatherName?.trim() || undefined,
    education: input.education?.trim() || undefined,
    experience: input.experience?.trim() || undefined,
    joiningDate: input.joiningDate,
    photoUrl,
    documents,
    duties: [],
    status: 'pending_approval',
    createdBy: getCurrentActorLabel('Accounts Department'),
    createdAt: new Date().toISOString(),
  };

  await persistStaff(person);
  return person;
}

export async function reviewStaffHire(params: {
  person: StaffMember;
  action: 'approved' | 'rejected';
  reviewedBy: string;
  note?: string;
  loginPassword?: string;
}): Promise<StaffMember> {
  if (params.person.status !== 'pending_approval') {
    throw new Error('This hire is not waiting for approval.');
  }

  const now = new Date().toISOString();
  const updated: StaffMember = {
    ...params.person,
    status: params.action === 'approved' ? 'active' : 'rejected',
    reviewedBy: params.reviewedBy,
    reviewedAt: now,
    reviewNote: params.note,
  };

  if (params.action === 'approved' && updated.email && updated.track === 'teacher') {
    try {
      const login = await provisionLoginAccount(updated.email, params.loginPassword);
      if (login.uid && !isDemoLoginEnabled) {
        await setDoc(doc(db, 'users', login.uid), {
          role: 'teacher',
          email: updated.email,
          name: updated.name,
          staffId: updated.id,
        }, { merge: true });
      }
    } catch {
      // Hire still succeeds if login already exists or Auth is unavailable.
    }
  }

  await persistStaff(updated);
  return updated;
}

export async function requestDutyAssignment(params: {
  person: StaffMember;
  kind: DutyKind;
  className?: string;
  section?: string;
  note?: string;
  title?: string;
}): Promise<StaffMember> {
  const option = DUTY_OPTIONS.find((item) => item.id === params.kind);
  if (!option) throw new Error('Duty select করুন।');
  if (option.needsClass && !params.className) throw new Error('Class select করুন।');

  if (option.custom && !params.title?.trim()) throw new Error('ট্যাগের নাম লিখুন।');
  const titleParts = [params.title?.trim() || option.label];
  if (params.className) titleParts.push(params.className);
  if (params.section) titleParts.push(params.section);

  const duty: DutyAssignment = {
    id: generateId('duty'),
    kind: params.kind,
    title: titleParts.join(' • '),
    className: params.className,
    section: params.section?.trim() || undefined,
    note: params.note?.trim() || undefined,
    status: 'pending',
    requestedBy: getCurrentActorLabel('Accounts Department'),
    requestedAt: new Date().toISOString(),
  };

  const updated: StaffMember = {
    ...params.person,
    duties: [...params.person.duties, duty],
  };
  await persistStaff(updated);
  await writeActivity({ action: 'create', entity: 'duty', entityId: duty.id, summary: `${params.person.name} · ${duty.title}` });
  return updated;
}

export async function assignDutyDirect(params: {
  person: StaffMember;
  kind: DutyKind;
  className?: string;
  section?: string;
  note?: string;
  title?: string;
  actorName: string;
}): Promise<StaffMember> {
  const option = DUTY_OPTIONS.find((item) => item.id === params.kind);
  if (!option) throw new Error('দায়িত্ব বেছে নিন।');
  if (option.needsClass && !params.className) throw new Error('ক্লাস বেছে নিন।');
  if (option.custom && !params.title?.trim()) throw new Error('ট্যাগের নাম লিখুন।');

  const titleParts = [params.title?.trim() || option.label];
  if (params.className) titleParts.push(params.className);
  if (params.section) titleParts.push(params.section);
  const now = new Date().toISOString();

  if (params.kind === 'coordinator' && params.className) {
    const already = params.person.duties.some(
      (duty) => duty.kind === 'coordinator' && duty.status === 'active' && sameClassSection(duty, params.className, params.section),
    );
    if (already) throw new Error('এই teacher আগেই এই ক্লাস/সেকশনের coordinator।');
    await endOtherCoordinatorsForClass(params.className, params.person.id, params.section);
  }

  const duty: DutyAssignment = {
    id: generateId('duty'),
    kind: params.kind,
    title: titleParts.join(' • '),
    className: params.className,
    section: params.section?.trim() || undefined,
    note: params.note?.trim() || undefined,
    status: 'active',
    requestedBy: params.actorName,
    requestedAt: now,
    approvedBy: params.actorName,
    approvedAt: now,
  };

  const updated: StaffMember = {
    ...params.person,
    duties: [...params.person.duties, duty],
  };
  await persistStaff(updated);
  await writeActivity({ action: 'approve', entity: 'duty', entityId: duty.id, summary: `${params.person.name} · ${duty.title}` });
  return updated;
}

export async function reviewDutyAssignment(params: {
  person: StaffMember;
  dutyId: string;
  action: 'approved' | 'rejected';
  reviewedBy: string;
  note?: string;
}): Promise<StaffMember> {
  const duty = params.person.duties.find((item) => item.id === params.dutyId);
  if (!duty) throw new Error('Duty request পাওয়া যায়নি।');
  if (duty.status !== 'pending') throw new Error('This duty is not pending.');

  const now = new Date().toISOString();
  if (params.action === 'approved' && duty.kind === 'coordinator' && duty.className) {
    await endOtherCoordinatorsForClass(duty.className, params.person.id, duty.section);
  }

  const updated: StaffMember = {
    ...params.person,
    duties: params.person.duties.map((item) =>
      item.id === params.dutyId
        ? {
            ...item,
            status: params.action === 'approved' ? 'active' : 'rejected',
            approvedBy: params.reviewedBy,
            approvedAt: now,
            reviewNote: params.note,
          }
        : item,
    ),
  };
  await persistStaff(updated);
  await writeActivity({
    action: params.action === 'approved' ? 'approve' : 'reject',
    entity: 'duty',
    entityId: params.dutyId,
    summary: params.person.name,
  });
  return updated;
}

export function activeDuties(person: StaffMember): DutyAssignment[] {
  return person.duties.filter((duty) => duty.status === 'active');
}

export function coordinatorDuties(person: StaffMember): DutyAssignment[] {
  return activeDuties(person).filter((duty) => duty.kind === 'coordinator' && duty.className);
}

export function isClassCoordinator(person: StaffMember): boolean {
  return coordinatorDuties(person).length > 0;
}

function isPermissionDenied(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  return code === 'permission-denied' || code === 'firestore/permission-denied';
}

async function readOwnStaffDoc(id: string): Promise<StaffMember | null> {
  try {
    const snapshot = await getDoc(doc(db, STAFF_COLLECTION, id));
    if (!snapshot.exists()) return null;
    return normalizeStaff(snapshot.data() as StaffMember, snapshot.id);
  } catch (error) {
    // A missing legacy id is denied (resource is null, so the email match cannot pass).
    if (isPermissionDenied(error)) return null;
    throw error;
  }
}

async function readLinkedStaffId(collectionName: string, id: string): Promise<string | undefined> {
  if (!id) return undefined;
  try {
    const snapshot = await getDoc(doc(db, collectionName, id));
    const staffId = snapshot.exists() ? snapshot.data()?.staffId : undefined;
    return typeof staffId === 'string' && staffId.trim() ? staffId.trim() : undefined;
  } catch (error) {
    if (isPermissionDenied(error)) return undefined;
    throw error;
  }
}

export async function fetchStaffMemberForCurrentUser(): Promise<StaffMember | null> {
  const actor = getCurrentActor();
  const email = actor.email.trim().toLowerCase();

  if (isDemoLoginEnabled) {
    const people = await fetchStaffMembers();
    if (email) {
      const match = people.find((person) => person.email?.trim().toLowerCase() === email);
      if (match) return match;
    }
    const name = actor.name.trim().toLowerCase();
    if (name) {
      const match = people.find(
        (person) => person.track === 'teacher' && person.name.trim().toLowerCase() === name,
      );
      if (match) return match;
    }
    return null;
  }

  const user = await waitForAuthUser();
  const uid = user.uid || actor.uid;
  const loginEmail = (user.email ?? email).trim().toLowerCase();
  const staffIds = [
    await readLinkedStaffId('users', uid),
    loginEmail ? await readLinkedStaffId('teacherAccess', loginEmail) : undefined,
    loginEmail ? await readLinkedStaffId('staffAccess', loginEmail) : undefined,
  ];

  for (const id of ownStaffLookupIds({ uid, email: loginEmail, staffIds })) {
    const person = await readOwnStaffDoc(id);
    if (!person) continue;
    const personEmail = person.email?.trim().toLowerCase();
    if (person.id === uid || !personEmail || personEmail === loginEmail) return person;
  }
  return null;
}

/** Creates a staff profile for a newly approved teacher login. Leaves an existing profile untouched. */
export async function ensureTeacherStaff(input: {
  email: string;
  name: string;
  mobile?: string;
  className?: string;
  section?: string;
  uid?: string;
  grantedBy: string;
  grantedAt: string;
}): Promise<string> {
  const email = input.email.trim().toLowerCase();
  const people = await fetchStaffMembers();
  const existing = people.find((person) => person.email?.trim().toLowerCase() === email);
  if (existing) {
    await syncTeacherAccessFor(existing);
    if (input.uid && !isDemoLoginEnabled) {
      await setDoc(doc(db, 'users', input.uid), { staffId: existing.id, role: 'teacher', email }, { merge: true });
    }
    return existing.id;
  }
  const duty: DutyAssignment | null = input.className
    ? {
        id: `class-${input.uid || email}`,
        kind: 'class_teacher',
        title: `${DUTY_TAG_LABELS.class_teacher} • ${input.className}${input.section ? ` • ${input.section}` : ''}`,
        className: input.className,
        section: input.section || undefined,
        status: 'active',
        requestedBy: input.grantedBy,
        requestedAt: input.grantedAt,
        approvedBy: input.grantedBy,
        approvedAt: input.grantedAt,
      }
    : null;
  const person: StaffMember = {
    id: input.uid || email,
    employeeId: input.mobile || email,
    track: 'teacher',
    category: 'Teacher',
    designation: 'Teacher',
    name: input.name,
    email,
    phone: input.mobile || '',
    joiningDate: input.grantedAt.slice(0, 10),
    documents: [],
    duties: duty ? [duty] : [],
    status: 'active',
    createdBy: input.grantedBy,
    createdAt: input.grantedAt,
  };
  await persistStaff(person);
  if (input.uid && !isDemoLoginEnabled) {
    await waitForAuthUser();
    await setDoc(doc(db, 'users', input.uid), { staffId: person.id, role: 'teacher', email }, { merge: true });
  }
  return person.id;
}

/** `classLabel` may be "Play – Rawdah"; teachers of that section or of the whole class match. */
export function teachersUnderClass(
  people: StaffMember[],
  classLabel: string,
  excludeId?: string,
): StaffMember[] {
  const { className, section } = parseClassSection(classLabel);
  return people
    .filter((person) => {
      if (excludeId && person.id === excludeId) return false;
      if (person.status !== 'active' || person.track !== 'teacher') return false;
      return activeDuties(person).some(
        (duty) =>
          (duty.kind === 'class_teacher' || duty.kind === 'subject_teacher') &&
          duty.className === className &&
          (!section || !duty.section || duty.section === section),
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function sameClassSection(duty: DutyAssignment, className: string, section?: string): boolean {
  return duty.className === className && (duty.section ?? '') === (section ?? '');
}

/** Rows keyed by class+section label ("Play – Rawdah"); legacy class-only duties keep their class name. */
export function coordinatorByClass(people: StaffMember[]): { className: string; section: string; label: string; person: StaffMember; duty: DutyAssignment }[] {
  const rows: { className: string; section: string; label: string; person: StaffMember; duty: DutyAssignment }[] = [];
  for (const person of people) {
    for (const duty of coordinatorDuties(person)) {
      const section = duty.section ?? '';
      rows.push({ className: duty.className as string, section, label: classSectionLabel(duty.className, section), person, duty });
    }
  }
  return rows.sort((a, b) => a.className.localeCompare(b.className));
}

async function endOtherCoordinatorsForClass(className: string, exceptPersonId: string, section?: string): Promise<void> {
  const people = await fetchStaffMembers();
  for (const person of people) {
    if (person.id === exceptPersonId) continue;
    const touched = person.duties.some(
      (duty) => duty.kind === 'coordinator' && duty.status === 'active' && sameClassSection(duty, className, section),
    );
    if (!touched) continue;
    await persistStaff({
      ...person,
      duties: person.duties.map((duty) =>
        duty.kind === 'coordinator' && duty.status === 'active' && sameClassSection(duty, className, section)
          ? { ...duty, status: 'ended' }
          : duty,
      ),
    });
  }
}

export function statusLabel(status: StaffHireStatus): string {
  if (status === 'pending_approval') return 'Pending Principal';
  if (status === 'active') return 'Onboarded';
  if (status === 'rejected') return 'Rejected';
  return 'Inactive';
}
