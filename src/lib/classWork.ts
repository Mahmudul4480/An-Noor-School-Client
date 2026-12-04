import { addDoc, collection, getDocs, query, serverTimestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { writeActivity } from './activityLog';
import { formatDateTime } from './utils';
import type { RosterEntry } from './teacherAccess';

export interface ClassResult {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  section: string;
  key: string;
  subject: string;
  term: string;
  score: number;
  maxScore: number;
  status: 'draft' | 'submitted';
  teacherEmail: string;
  teacherName: string;
  updatedAtIso: string;
}

export interface GuardianNotice {
  id: string;
  className: string;
  section: string;
  key: string;
  title: string;
  body: string;
  studentIds: string[];
  teacherEmail: string;
  teacherName: string;
  createdAtIso: string;
}

export async function fetchResultsForKey(key: string): Promise<ClassResult[]> {
  if (isDemoLoginEnabled || !key) return [];
  await waitForAuthUser();
  const snap = await getDocs(query(collection(db, 'classResults'), where('key', '==', key)));
  return snap.docs
    .map((document) => ({ id: document.id, ...(document.data() as Omit<ClassResult, 'id'>) }))
    .sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
}

export async function saveClassResults(input: {
  className: string;
  section: string;
  key: string;
  subject: string;
  term: string;
  teacherName: string;
  rows: { student: RosterEntry; score: number; maxScore: number }[];
}): Promise<void> {
  const subject = input.subject.trim();
  if (!input.key) throw new Error('ক্লাস বেছে নিন।');
  if (!subject) throw new Error('বিষয়ের নাম লিখুন।');
  if (!input.rows.length) throw new Error('এই ক্লাসে কোনো ছাত্র নেই।');
  if (isDemoLoginEnabled) return;
  const user = await waitForAuthUser();
  const email = (user.email ?? '').trim().toLowerCase();
  const now = new Date().toISOString();
  for (const row of input.rows) {
    await addDoc(collection(db, 'classResults'), {
      studentId: row.student.studentId,
      studentName: row.student.name || '',
      className: input.className,
      section: input.section,
      key: input.key,
      subject,
      term: input.term.trim() || 'চলতি',
      score: row.score,
      maxScore: row.maxScore,
      status: 'submitted',
      teacherEmail: email,
      teacherName: input.teacherName,
      updatedAtIso: now,
      updatedAt: serverTimestamp(),
    });
  }
  await writeActivity({
    action: 'create',
    entity: 'classResults',
    entityId: input.key,
    summary: `${subject} · ${input.className}`,
  });
}

export async function fetchNoticesForKey(key: string): Promise<GuardianNotice[]> {
  if (isDemoLoginEnabled || !key) return [];
  await waitForAuthUser();
  const snap = await getDocs(query(collection(db, 'guardianNotices'), where('key', '==', key)));
  return snap.docs
    .map((document) => ({ id: document.id, ...(document.data() as Omit<GuardianNotice, 'id'>) }))
    .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
}

export function noticeTime(value?: string): string {
  return formatDateTime(value);
}

export async function saveGuardianNotice(input: {
  className: string;
  section: string;
  key: string;
  title: string;
  body: string;
  studentIds: string[];
  teacherName: string;
}): Promise<void> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (!input.key) throw new Error('ক্লাস বেছে নিন।');
  if (!title) throw new Error('নোটিশের শিরোনাম লিখুন।');
  if (!body) throw new Error('নোটিশের বিবরণ লিখুন।');
  if (!input.studentIds.length) throw new Error('এই ক্লাসে কোনো ছাত্র নেই।');
  if (isDemoLoginEnabled) return;
  const user = await waitForAuthUser();
  const now = new Date().toISOString();
  await addDoc(collection(db, 'guardianNotices'), {
    className: input.className,
    section: input.section,
    key: input.key,
    title,
    body,
    studentIds: input.studentIds,
    teacherEmail: (user.email ?? '').trim().toLowerCase(),
    teacherName: input.teacherName,
    createdAtIso: now,
    createdAt: serverTimestamp(),
  });
  await writeActivity({
    action: 'create',
    entity: 'guardianNotice',
    entityId: input.key,
    summary: title,
  });
}
