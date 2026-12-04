import { collection, doc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { createManualInvoice, fetchInvoices } from './invoices';
import { fetchStudents, updateStudent } from './students';
import { requestTransferCertificate } from './transferCertificates';
import { dhakaToday, omitUndefined } from './utils';
import { planReEnroll, sectionForClass, type ReEnrollAction } from './academicProgress';
import type { StudentShift } from './shifts';
import type { Student } from '../types';

const COLLECTION = 'studentEnrollments';
const LOCAL_KEY = 'an-noor-enrollments';

export type { ReEnrollAction };

export interface ReEnrollChoice {
  studentId: string;
  action: ReEnrollAction;
  nextClass: string;
  nextShift: StudentShift;
  reason?: string;
}

export type EnrollmentStatus = 'awaiting_fee' | 'promoted' | 'leaving';

export interface StudentEnrollmentRecord {
  id: string;
  studentId: string;
  studentName: string;
  fromYear?: string;
  fromClass: string;
  fromShift?: StudentShift;
  fromSection?: string;
  toYear: string;
  toClass?: string;
  toShift?: StudentShift;
  action: ReEnrollAction;
  status: EnrollmentStatus;
  feeAmount: number;
  invoiceId?: string;
  createdAt: string;
  createdBy?: string;
}

function readLocal(): StudentEnrollmentRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as StudentEnrollmentRecord[]) : [];
  } catch {
    return [];
  }
}

export function studentsForReEnrollment(students: Student[], className: string, targetYear?: string): Student[] {
  return students
    .filter((student) => {
      if (student.status !== 'Active') return false;
      if (className !== 'all' && student.class !== className) return false;
      if (targetYear && student.academicYear === targetYear) return false;
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'bn'));
}

export function enrollmentBlocksChoice(history: StudentEnrollmentRecord[], studentId: string, targetYear: string): StudentEnrollmentRecord | undefined {
  return history.find((row) => row.studentId === studentId && row.toYear === targetYear && (row.status === 'awaiting_fee' || row.status === 'promoted' || row.status === 'leaving'));
}

export async function fetchEnrollmentHistory(): Promise<StudentEnrollmentRecord[]> {
  if (isDemoLoginEnabled) return readLocal();
  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, COLLECTION)));
  return snapshot.docs.map((document) => {
    const data = document.data() as StudentEnrollmentRecord;
    return {
      ...data,
      id: document.id,
      status: data.status || (data.action === 'leave' ? 'leaving' : 'promoted'),
    };
  });
}

async function saveRecord(record: StudentEnrollmentRecord): Promise<void> {
  if (isDemoLoginEnabled) {
    const all = readLocal().filter((row) => row.id !== record.id);
    localStorage.setItem(LOCAL_KEY, JSON.stringify([record, ...all]));
    return;
  }
  await setDoc(doc(db, COLLECTION, record.id), omitUndefined({ ...record, updatedAt: serverTimestamp() }));
}

async function moveStudent(student: Student, choice: ReEnrollChoice, academicYear: string, actor: string): Promise<void> {
  await updateStudent({
    studentId: student.studentId,
    name: student.name,
    class: choice.action === 'repeat' ? student.class : choice.nextClass,
    section: sectionForClass(choice.action === 'repeat' ? student.class : choice.nextClass, student.section),
    shift: choice.nextShift,
    roll: student.roll,
    guardianName: student.guardianName,
    guardianContact: student.guardianContact,
    guardianEmail: student.guardianEmail,
    dob: student.dob,
    gender: student.gender,
    fatherName: student.fatherName,
    academicYear,
    correctionReason: `পুনঃভর্তি ${academicYear}`,
    correctedBy: actor,
  });
}

/**
 * Queues the new session. A fee waits for the existing payment approval before the
 * class changes. No fee promotes immediately. Leaving opens a transfer certificate
 * for the principal and does not delete the student.
 */
export async function applyReEnrollment(input: {
  academicYear: string;
  feeAmount: number;
  choices: ReEnrollChoice[];
  actor: string;
}): Promise<{ moved: number; waiting: number; left: number; invoices: number }> {
  const [students, history] = await Promise.all([fetchStudents(), fetchEnrollmentHistory()]);
  const byId = new Map(students.map((student) => [student.studentId, student]));
  let moved = 0;
  let waiting = 0;
  let left = 0;
  let invoices = 0;
  const fee = Math.max(0, Number(input.feeAmount) || 0);

  for (const choice of input.choices) {
    const student = byId.get(choice.studentId);
    if (!student || student.status !== 'Active') continue;
    if (enrollmentBlocksChoice(history, student.studentId, input.academicYear)) continue;
    const plan = planReEnroll(choice.action, fee);
    const record: StudentEnrollmentRecord = {
      id: `enr-${student.studentId}-${input.academicYear}-${Date.now()}`,
      studentId: student.studentId,
      studentName: student.name,
      fromYear: student.academicYear,
      fromClass: student.class,
      fromShift: student.shift,
      fromSection: student.section,
      toYear: input.academicYear,
      toClass: choice.action === 'leave' ? student.class : (choice.action === 'repeat' ? student.class : choice.nextClass),
      toShift: choice.action === 'leave' ? student.shift : choice.nextShift,
      action: choice.action,
      status: plan === 'await_fee' ? 'awaiting_fee' : plan === 'request_tc' ? 'leaving' : 'promoted',
      feeAmount: plan === 'request_tc' ? 0 : fee,
      createdAt: new Date().toISOString(),
      createdBy: input.actor,
    };

    if (plan === 'request_tc') {
      await requestTransferCertificate({
        student,
        reason: choice.reason?.trim() || 'পুনঃভর্তি নয় — স্কুল ছাড়ছে',
        actor: input.actor,
      });
      left += 1;
    } else if (plan === 'promote_now') {
      await moveStudent(student, choice, input.academicYear, input.actor);
      moved += 1;
    } else {
      const invoice = await createManualInvoice({
        studentId: student.studentId,
        billingMonth: dhakaToday().slice(0, 7),
        lineItems: [{ key: 'reEnrollmentFee', label: `পুনঃভর্তি ফি ${input.academicYear}`, amount: fee }],
        note: `reenroll:${record.id}`,
      });
      record.invoiceId = invoice.id;
      invoices += 1;
      waiting += 1;
    }
    await saveRecord(record);
    history.push(record);
  }

  return { moved, waiting, left, invoices };
}

/** Called after a re-enrollment invoice is fully paid and approved. Idempotent. */
export async function settleReadyReEnrollments(): Promise<number> {
  const [history, invoices] = await Promise.all([fetchEnrollmentHistory(), fetchInvoices()]);
  let count = 0;
  for (const row of history) {
    if (row.status !== 'awaiting_fee' || !row.invoiceId) continue;
    const invoice = invoices.find((item) => item.id === row.invoiceId);
    if (invoice?.status !== 'paid') continue;
    if (await settlePaidReEnrollment(row.invoiceId)) count += 1;
  }
  return count;
}

export async function settlePaidReEnrollment(invoiceId: string): Promise<boolean> {
  const history = isDemoLoginEnabled
    ? readLocal()
    : (await getDocs(query(collection(db, COLLECTION), where('invoiceId', '==', invoiceId)))).docs.map((document) => ({ ...(document.data() as StudentEnrollmentRecord), id: document.id }));
  const record = history.find((row) => row.invoiceId === invoiceId && row.status === 'awaiting_fee');
  if (!record || !record.toClass) return false;
  const students = await fetchStudents();
  const student = students.find((item) => item.studentId === record.studentId);
  if (!student || student.status !== 'Active') return false;
  await moveStudent(student, {
    studentId: student.studentId,
    action: record.action === 'leave' ? 'promote' : record.action,
    nextClass: record.toClass,
    nextShift: record.toShift || (student.shift === 'morning' ? 'morning' : 'day'),
  }, record.toYear, record.createdBy || 'Accounts');
  await saveRecord({ ...record, status: 'promoted' });
  return true;
}
