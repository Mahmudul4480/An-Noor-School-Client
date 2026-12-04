import { collection, doc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { writeActivity } from './activityLog';
import { compileClassResults, gradeForMark } from './grades';
import { scopeKey } from './teacherTasks';
import { fetchStudents } from './students';
import { omitUndefined } from './utils';
import type { Student } from '../types';

const EXAMS = 'exams';
const MARKS = 'classResults';
const CARDS = 'resultCards';
const LOCAL_EXAMS = 'an-noor-exams';
const LOCAL_MARKS = 'an-noor-exam-marks';
const LOCAL_CARDS = 'an-noor-result-cards';

export type ExamStatus = 'draft' | 'open' | 'finalized' | 'published';

export interface ExamSubject {
  name: string;
  fullMarks: number;
  passMarks: number;
}

export interface SchoolExam {
  id: string;
  name: string;
  academicYear: string;
  className: string;
  section: string;
  key: string;
  subjects: ExamSubject[];
  status: ExamStatus;
  createdBy: string;
  createdAt: string;
  finalizedBy?: string;
  finalizedAt?: string;
  publishedBy?: string;
  publishedAt?: string;
}

export interface ExamMark {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  className: string;
  section: string;
  key: string;
  subject: string;
  term: string;
  score: number;
  maxScore: number;
  passMarks: number;
  grade: string;
  gradePoint: number;
  status: 'submitted';
  published: boolean;
  teacherEmail: string;
  teacherName: string;
  updatedAtIso: string;
}

export interface ResultCardRecord {
  id: string;
  examId: string;
  examName: string;
  academicYear: string;
  studentId: string;
  studentName: string;
  className: string;
  section: string;
  roll: string;
  key: string;
  subjects: { subject: string; score: number; fullMarks: number; passMarks: number; grade: string; point: number }[];
  total: number;
  fullTotal: number;
  gpa: number;
  grade: string;
  position: number;
  attendanceTracked: boolean;
  attendancePresent: number;
  attendanceTotal: number;
  status: 'published';
  publishedBy: string;
  publishedAt: string;
}

function readLocal<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocal<T>(key: string, rows: T[]) {
  localStorage.setItem(key, JSON.stringify(rows));
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'subject';
}

export function markDocId(examId: string, studentId: string, subject: string): string {
  return `${examId}__${studentId}__${slug(subject)}`.slice(0, 700);
}

export function cardDocId(examId: string, studentId: string): string {
  return `${examId}__${studentId}`.slice(0, 700);
}

export function studentsInExam(students: Student[], exam: Pick<SchoolExam, 'className' | 'section'>): Student[] {
  return students
    .filter((student) => student.status === 'Active' && student.class === exam.className && (!exam.section || (student.section ?? '') === exam.section))
    .sort((a, b) => (a.roll ?? '').localeCompare(b.roll ?? '', undefined, { numeric: true }) || a.name.localeCompare(b.name));
}

export async function fetchExams(): Promise<SchoolExam[]> {
  if (isDemoLoginEnabled) return readLocal<SchoolExam>(LOCAL_EXAMS);
  await waitForAuthUser();
  const snap = await getDocs(collection(db, EXAMS));
  return snap.docs
    .map((document) => ({ id: document.id, ...(document.data() as Omit<SchoolExam, 'id'>) }))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function saveExam(input: {
  id?: string;
  name: string;
  academicYear: string;
  className: string;
  section?: string;
  subjects: ExamSubject[];
  actor: string;
}): Promise<SchoolExam> {
  const name = input.name.trim();
  const subjects = input.subjects
    .map((subject) => ({
      name: subject.name.trim(),
      fullMarks: Number(subject.fullMarks),
      passMarks: Number(subject.passMarks),
    }))
    .filter((subject) => subject.name && subject.fullMarks > 0 && subject.passMarks >= 0 && subject.passMarks <= subject.fullMarks);
  if (!name) throw new Error('exam-name');
  if (!input.className) throw new Error('exam-class');
  if (!subjects.length) throw new Error('exam-subjects');
  const existing = input.id ? (await fetchExams()).find((exam) => exam.id === input.id) : undefined;
  if (existing?.status === 'published') throw new Error('exam-published');
  const exam: SchoolExam = {
    id: input.id || `exam-${Date.now()}`,
    name,
    academicYear: input.academicYear.trim(),
    className: input.className,
    section: input.section?.trim() || '',
    key: scopeKey(input.className, input.section),
    subjects,
    status: existing?.status === 'finalized' ? 'finalized' : 'open',
    createdBy: existing?.createdBy || input.actor,
    createdAt: existing?.createdAt || new Date().toISOString(),
    finalizedBy: existing?.finalizedBy,
    finalizedAt: existing?.finalizedAt,
  };
  if (isDemoLoginEnabled) {
    const all = readLocal<SchoolExam>(LOCAL_EXAMS).filter((row) => row.id !== exam.id);
    writeLocal(LOCAL_EXAMS, [exam, ...all]);
    return exam;
  }
  const user = await waitForAuthUser();
  await setDoc(doc(db, EXAMS, exam.id), omitUndefined({ ...exam, updatedAt: serverTimestamp(), updatedBy: user.email ?? input.actor }));
  await writeActivity({ action: existing ? 'update' : 'create', entity: 'exam', entityId: exam.id, summary: `${exam.name} · ${exam.className}` });
  return exam;
}

export async function fetchMarksForExam(exam: Pick<SchoolExam, 'id' | 'key'>): Promise<ExamMark[]> {
  if (isDemoLoginEnabled) return readLocal<ExamMark>(LOCAL_MARKS).filter((mark) => mark.examId === exam.id);
  await waitForAuthUser();
  const snap = await getDocs(query(collection(db, MARKS), where('key', '==', exam.key)));
  return snap.docs
    .map((document) => ({ id: document.id, ...(document.data() as Omit<ExamMark, 'id'>) }))
    .filter((mark) => mark.examId === exam.id);
}

export async function saveExamMarks(input: {
  exam: SchoolExam;
  teacherName: string;
  rows: { studentId: string; studentName: string; subject: string; score: number }[];
}): Promise<void> {
  if (input.exam.status === 'published') throw new Error('exam-published');
  if (!input.rows.length) throw new Error('exam-marks');
  const user = isDemoLoginEnabled ? null : await waitForAuthUser();
  const email = (user?.email ?? 'demo@school').trim().toLowerCase();
  const now = new Date().toISOString();
  const next: ExamMark[] = input.rows.map((row) => {
    const subject = input.exam.subjects.find((item) => item.name === row.subject);
    if (!subject) throw new Error('exam-subject');
    const band = gradeForMark(row.score, subject.fullMarks, subject.passMarks);
    return {
      id: markDocId(input.exam.id, row.studentId, row.subject),
      examId: input.exam.id,
      studentId: row.studentId,
      studentName: row.studentName,
      className: input.exam.className,
      section: input.exam.section,
      key: input.exam.key,
      subject: row.subject,
      term: input.exam.name,
      score: row.score,
      maxScore: subject.fullMarks,
      passMarks: subject.passMarks,
      grade: band.grade,
      gradePoint: band.point,
      status: 'submitted',
      published: false,
      teacherEmail: email,
      teacherName: input.teacherName,
      updatedAtIso: now,
    };
  });
  if (isDemoLoginEnabled) {
    const kept = readLocal<ExamMark>(LOCAL_MARKS).filter((mark) => !next.some((row) => row.id === mark.id));
    writeLocal(LOCAL_MARKS, [...kept, ...next]);
    return;
  }
  for (const mark of next) {
    await setDoc(doc(db, MARKS, mark.id), omitUndefined({ ...mark, updatedAt: serverTimestamp() }));
  }
  await writeActivity({ action: 'update', entity: 'classResults', entityId: input.exam.id, summary: `${input.exam.name} · ${input.rows.length}` });
}

async function attendanceSnapshot(key: string, studentIds: string[]): Promise<Record<string, { present: number; total: number }>> {
  const map: Record<string, { present: number; total: number }> = {};
  studentIds.forEach((id) => { map[id] = { present: 0, total: 0 }; });
  if (isDemoLoginEnabled || !studentIds.length) return map;
  const snap = await getDocs(query(collection(db, 'attendance'), where('key', '==', key)));
  snap.docs.forEach((document) => {
    const records = (document.data().records ?? {}) as Record<string, { status?: string }>;
    studentIds.forEach((id) => {
      const record = records[id];
      if (!record?.status) return;
      map[id].total += 1;
      if (record.status === 'present' || record.status === 'late') map[id].present += 1;
    });
  });
  return map;
}

export async function finalizeExam(exam: SchoolExam, actor: string, roster?: { studentId: string; name: string }[]): Promise<SchoolExam> {
  if (exam.status === 'published') throw new Error('exam-published');
  const [students, marks] = await Promise.all([
    roster
      ? Promise.resolve(roster.map((student) => ({ studentId: student.studentId, name: student.name })))
      : fetchStudents().then((rows) => studentsInExam(rows, exam).map((student) => ({ studentId: student.studentId, name: student.name }))),
    fetchMarksForExam(exam),
  ]);
  const compiled = compileClassResults({ students, subjects: exam.subjects, marks });
  if (!compiled.ok) throw new Error('exam-incomplete');
  const next: SchoolExam = { ...exam, status: 'finalized', finalizedBy: actor, finalizedAt: new Date().toISOString() };
  await persistExam(next);
  return next;
}

async function persistExam(exam: SchoolExam): Promise<void> {
  if (isDemoLoginEnabled) {
    const all = readLocal<SchoolExam>(LOCAL_EXAMS).filter((row) => row.id !== exam.id);
    writeLocal(LOCAL_EXAMS, [exam, ...all]);
    return;
  }
  await setDoc(doc(db, EXAMS, exam.id), omitUndefined({ ...exam, updatedAt: serverTimestamp() }));
}

export async function publishExam(exam: SchoolExam, actor: string): Promise<ResultCardRecord[]> {
  if (exam.status !== 'finalized') throw new Error('exam-finalize-first');
  const [students, marks] = await Promise.all([
    fetchStudents().then((rows) => studentsInExam(rows, exam)),
    fetchMarksForExam(exam),
  ]);
  const compiled = compileClassResults({
    students: students.map((student) => ({ studentId: student.studentId, name: student.name })),
    subjects: exam.subjects,
    marks,
  });
  if (!compiled.ok) throw new Error('exam-incomplete');
  const attendance = await attendanceSnapshot(exam.key, students.map((student) => student.studentId));
  const publishedAt = new Date().toISOString();
  const cards: ResultCardRecord[] = compiled.rows.map((row) => {
    const student = students.find((item) => item.studentId === row.studentId);
    const seen = attendance[row.studentId] ?? { present: 0, total: 0 };
    return {
      id: cardDocId(exam.id, row.studentId),
      examId: exam.id,
      examName: exam.name,
      academicYear: exam.academicYear,
      studentId: row.studentId,
      studentName: row.name,
      className: exam.className,
      section: student?.section || exam.section,
      roll: student?.roll || '',
      key: exam.key,
      subjects: row.subjects.map((subject) => ({
        subject: subject.subject,
        score: subject.score,
        fullMarks: subject.fullMarks,
        passMarks: subject.passMarks,
        grade: subject.grade,
        point: subject.point,
      })),
      total: row.overall.total,
      fullTotal: row.overall.fullTotal,
      gpa: row.overall.gpa,
      grade: row.overall.grade,
      position: row.position,
      attendanceTracked: seen.total > 0,
      attendancePresent: seen.present,
      attendanceTotal: seen.total,
      status: 'published',
      publishedBy: actor,
      publishedAt,
    };
  });
  if (isDemoLoginEnabled) {
    const kept = readLocal<ResultCardRecord>(LOCAL_CARDS).filter((card) => card.examId !== exam.id);
    writeLocal(LOCAL_CARDS, [...kept, ...cards]);
    const markRows = readLocal<ExamMark>(LOCAL_MARKS).map((mark) => (mark.examId === exam.id ? { ...mark, published: true } : mark));
    writeLocal(LOCAL_MARKS, markRows);
  } else {
    for (const card of cards) {
      await setDoc(doc(db, CARDS, card.id), omitUndefined({ ...card }));
    }
    const locked = marks.map((mark) => ({ ...mark, published: true }));
    for (const mark of locked) {
      await setDoc(doc(db, MARKS, mark.id), omitUndefined({ ...mark, updatedAt: serverTimestamp() }));
    }
  }
  await persistExam({ ...exam, status: 'published', publishedBy: actor, publishedAt });
  if (!isDemoLoginEnabled) {
    await writeActivity({ action: 'approve', entity: 'resultCard', entityId: exam.id, summary: `${exam.name} · ${cards.length}` });
  }
  return cards;
}

export async function fetchCardsForExam(examId: string): Promise<ResultCardRecord[]> {
  if (isDemoLoginEnabled) return readLocal<ResultCardRecord>(LOCAL_CARDS).filter((card) => card.examId === examId);
  await waitForAuthUser();
  const snap = await getDocs(query(collection(db, CARDS), where('examId', '==', examId)));
  return snap.docs.map((document) => ({ id: document.id, ...(document.data() as Omit<ResultCardRecord, 'id'>) }));
}

export async function fetchCardsForStudent(studentId: string): Promise<ResultCardRecord[]> {
  if (isDemoLoginEnabled) {
    return readLocal<ResultCardRecord>(LOCAL_CARDS).filter((card) => card.studentId === studentId && card.status === 'published');
  }
  await waitForAuthUser();
  const snap = await getDocs(query(collection(db, CARDS), where('studentId', '==', studentId)));
  return snap.docs
    .map((document) => ({ id: document.id, ...(document.data() as Omit<ResultCardRecord, 'id'>) }))
    .filter((card) => card.status === 'published');
}
