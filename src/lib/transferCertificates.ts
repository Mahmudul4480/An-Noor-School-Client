import { collection, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { writeActivity } from './activityLog';
import { fetchInvoices } from './invoices';
import { fetchStudents, updateStudentStatus } from './students';
import { dhakaToday, omitUndefined } from './utils';
import type { Student } from '../types';

const COLLECTION = 'transferCertificates';
const LOCAL_KEY = 'an-noor-transfer-certificates';

export type TcStatus = 'pending' | 'issued' | 'rejected';

export interface TransferCertificate {
  id: string;
  serial?: string;
  studentId: string;
  studentName: string;
  fatherName?: string;
  guardianName?: string;
  className: string;
  section?: string;
  academicYear?: string;
  duesClear: boolean;
  reason: string;
  status: TcStatus;
  requestedBy: string;
  requestedAt: string;
  issuedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

function readLocal(): TransferCertificate[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as TransferCertificate[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(rows: TransferCertificate[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
}

export async function fetchTransferCertificates(): Promise<TransferCertificate[]> {
  if (isDemoLoginEnabled) return readLocal().sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));
  await waitForAuthUser();
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs
    .map((document) => ({ id: document.id, ...(document.data() as Omit<TransferCertificate, 'id'>) }))
    .sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));
}

export async function studentHasDues(studentId: string): Promise<boolean> {
  const invoices = await fetchInvoices({ studentId });
  return invoices.some((invoice) => {
    if (invoice.status === 'cancelled' || invoice.status === 'paid') return false;
    const due = invoice.totalAmount - invoice.paidAmount - (invoice.discountAmount || 0);
    return due > 0;
  });
}

function nextSerial(existing: TransferCertificate[], date = dhakaToday()): string {
  const year = date.slice(0, 4);
  const prefix = `TC-${year}-`;
  const max = existing
    .map((row) => row.serial || '')
    .filter((serial) => serial.startsWith(prefix))
    .map((serial) => parseInt(serial.slice(prefix.length), 10))
    .filter((num) => !Number.isNaN(num))
    .reduce((best, num) => Math.max(best, num), 0);
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export async function requestTransferCertificate(input: {
  student: Student;
  reason: string;
  actor: string;
}): Promise<TransferCertificate> {
  const existing = await fetchTransferCertificates();
  const open = existing.find((row) => row.studentId === input.student.studentId && (row.status === 'pending' || row.status === 'issued'));
  if (open) return open;
  const duesClear = !(await studentHasDues(input.student.studentId));
  const record: TransferCertificate = {
    id: `tc-${input.student.studentId}-${Date.now()}`,
    studentId: input.student.studentId,
    studentName: input.student.name,
    fatherName: input.student.fatherName,
    guardianName: input.student.guardianName,
    className: input.student.class,
    section: input.student.section,
    academicYear: input.student.academicYear,
    duesClear,
    reason: input.reason.trim() || 'Leaving the school',
    status: 'pending',
    requestedBy: input.actor,
    requestedAt: new Date().toISOString(),
  };
  await persist(record, true);
  return record;
}

async function persist(record: TransferCertificate, isNew = false): Promise<void> {
  if (isDemoLoginEnabled) {
    const all = readLocal().filter((row) => row.id !== record.id);
    writeLocal([record, ...all]);
    return;
  }
  await setDoc(doc(db, COLLECTION, record.id), omitUndefined({ ...record, updatedAt: serverTimestamp() }));
  if (isNew) {
    await writeActivity({ action: 'create', entity: 'transferCertificate', entityId: record.id, summary: record.studentName });
  }
}

export async function reviewTransferCertificate(input: {
  record: TransferCertificate;
  action: 'approved' | 'rejected';
  actor: string;
  note?: string;
}): Promise<TransferCertificate> {
  if (input.record.status !== 'pending') throw new Error('tc-not-pending');
  if (input.action === 'rejected') {
    const rejected: TransferCertificate = {
      ...input.record,
      status: 'rejected',
      reviewedBy: input.actor,
      reviewNote: input.note,
    };
    await persist(rejected);
    return rejected;
  }
  const all = await fetchTransferCertificates();
  const issued: TransferCertificate = {
    ...input.record,
    status: 'issued',
    serial: input.record.serial || nextSerial(all),
    issuedAt: new Date().toISOString(),
    reviewedBy: input.actor,
    reviewNote: input.note,
    duesClear: !(await studentHasDues(input.record.studentId)),
  };
  await persist(issued);
  const students = await fetchStudents();
  const student = students.find((item) => item.studentId === input.record.studentId);
  if (student && student.status !== 'left') {
    await updateStudentStatus(student.studentId, 'left', issued.reason);
  }
  if (!isDemoLoginEnabled) {
    await writeActivity({ action: 'approve', entity: 'transferCertificate', entityId: issued.id, summary: issued.serial });
  }
  return issued;
}
