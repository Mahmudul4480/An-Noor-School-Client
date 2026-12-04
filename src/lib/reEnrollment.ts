import { collection, doc, getDocs, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { createManualInvoice } from './invoices';
import { fetchStudents, updateStudent, updateStudentStatus } from './students';
import { dhakaToday, omitUndefined } from './utils';
import type { StudentShift } from './shifts';
import type { Student } from '../types';

const COLLECTION = 'studentEnrollments';
const LOCAL_KEY = 'an-noor-enrollments';

export type ReEnrollAction = 'promote' | 'repeat' | 'leave';

export interface ReEnrollChoice {
  studentId: string;
  action: ReEnrollAction;
  nextClass: string;
  nextShift: StudentShift;
}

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

export function studentsForReEnrollment(students: Student[], className: string): Student[] {
  return students
    .filter((student) => student.status === 'Active' && (className === 'all' || student.class === className))
    .sort((a, b) => a.name.localeCompare(b.name, 'bn'));
}

export async function fetchEnrollmentHistory(): Promise<StudentEnrollmentRecord[]> {
  if (isDemoLoginEnabled) return readLocal();
  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, COLLECTION)));
  return snapshot.docs.map((document) => ({ ...(document.data() as StudentEnrollmentRecord), id: document.id }));
}

async function saveRecord(record: StudentEnrollmentRecord): Promise<void> {
  if (isDemoLoginEnabled) {
    const all = readLocal();
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...all, record]));
    return;
  }
  await setDoc(doc(db, COLLECTION, record.id), omitUndefined({ ...record, createdAt: serverTimestamp() }));
}

/**
 * Writes a history row for the old year, then moves the live student.
 * The old year is not deleted. A fee, when there is one, becomes an invoice
 * and follows the normal collection approval rules.
 */
export async function applyReEnrollment(input: {
  academicYear: string;
  feeAmount: number;
  choices: ReEnrollChoice[];
  actor: string;
}): Promise<{ moved: number; left: number; invoices: number }> {
  const students = await fetchStudents();
  const byId = new Map(students.map((student) => [student.studentId, student]));
  let moved = 0;
  let left = 0;
  let invoices = 0;
  const fee = Math.max(0, Number(input.feeAmount) || 0);

  for (const choice of input.choices) {
    const student = byId.get(choice.studentId);
    if (!student || student.status !== 'Active') continue;
    const record: StudentEnrollmentRecord = {
      id: `enr-${student.studentId}-${input.academicYear}-${Date.now()}`,
      studentId: student.studentId,
      studentName: student.name,
      fromYear: student.academicYear,
      fromClass: student.class,
      fromShift: student.shift,
      fromSection: student.section,
      toYear: input.academicYear,
      toClass: choice.action === 'leave' ? student.class : choice.nextClass,
      toShift: choice.action === 'leave' ? student.shift : choice.nextShift,
      action: choice.action,
      feeAmount: choice.action === 'leave' ? 0 : fee,
      createdAt: new Date().toISOString(),
      createdBy: input.actor,
    };

    if (choice.action === 'leave') {
      await updateStudentStatus(student.studentId, 'Inactive', `পুনঃভর্তি নয় — ${input.academicYear}`);
      left += 1;
    } else {
      await updateStudent({
        studentId: student.studentId,
        name: student.name,
        class: choice.action === 'repeat' ? student.class : choice.nextClass,
        section: student.section,
        shift: choice.nextShift,
        roll: student.roll,
        guardianName: student.guardianName,
        guardianContact: student.guardianContact,
        guardianEmail: student.guardianEmail,
        dob: student.dob,
        gender: student.gender,
        fatherName: student.fatherName,
        academicYear: input.academicYear,
        correctionReason: `পুনঃভর্তি ${input.academicYear}`,
        correctedBy: input.actor,
      });
      moved += 1;
      if (fee > 0) {
        const invoice = await createManualInvoice({
          studentId: student.studentId,
          billingMonth: dhakaToday().slice(0, 7),
          lineItems: [{ key: 'reEnrollmentFee', label: `পুনঃভর্তি ফি ${input.academicYear}`, amount: fee }],
          note: 'পুনঃভর্তি',
        });
        record.invoiceId = invoice.id;
        invoices += 1;
      }
    }
    await saveRecord(record);
  }

  return { moved, left, invoices };
}
