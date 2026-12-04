import { collection, doc, getDocs, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { generateRemainingTuitionForStudent } from './invoices';
import { fetchStudents } from './students';
import { omitUndefined, toIsoString } from './utils';
import type { Student, TuitionReduction } from '../types';

const COLLECTION = 'tuitionReductionRequests';
const LOCAL_KEY = 'an-noor-tuition-reductions';

export interface TuitionReductionRequest {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  academicYear: string;
  standardAmount: number;
  reducedAmount: number;
  reason: string;
  reasonCode?: string;
  discountAccountId?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedBy: string;
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  note?: string;
}

function readLocal(): TuitionReductionRequest[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as TuitionReductionRequest[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(rows: TuitionReductionRequest[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
}

export async function fetchTuitionReductionRequests(): Promise<TuitionReductionRequest[]> {
  if (isDemoLoginEnabled) return readLocal().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, COLLECTION)));
  return snapshot.docs
    .map((document) => {
      const data = document.data() as TuitionReductionRequest;
      return { ...data, id: data.id || document.id, createdAt: toIsoString(data.createdAt) };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function requestTuitionReduction(input: Omit<TuitionReductionRequest, 'id' | 'status' | 'createdAt'>): Promise<TuitionReductionRequest> {
  if (!input.studentId) throw new Error('শিক্ষার্থী বেছে নিন');
  if (!(input.reducedAmount < input.standardAmount)) throw new Error('কমানো টিউশন নিয়মিত ফির চেয়ে কম হতে হবে');
  if (!input.reason.trim()) throw new Error('কারণ লিখুন');
  if (!input.discountAccountId) throw new Error('ছাড়ের খাত বেছে নিন');
  const request: TuitionReductionRequest = {
    ...input,
    id: `tred-${Date.now()}`,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  if (isDemoLoginEnabled) {
    writeLocal([request, ...readLocal()]);
    return request;
  }
  await waitForAuthUser();
  await setDoc(doc(db, COLLECTION, request.id), omitUndefined({ ...request, createdAt: serverTimestamp() }));
  return request;
}

export async function reviewTuitionReduction(params: {
  request: TuitionReductionRequest;
  action: 'approved' | 'rejected';
  reviewedBy: string;
  note?: string;
}): Promise<TuitionReductionRequest> {
  const updated: TuitionReductionRequest = {
    ...params.request,
    status: params.action,
    reviewedBy: params.reviewedBy,
    reviewedAt: new Date().toISOString(),
    note: params.note,
  };
  if (params.action === 'approved') {
    const students = await fetchStudents();
    const student = students.find((item) => item.studentId === params.request.studentId);
    if (!student) throw new Error('শিক্ষার্থী পাওয়া যায়নি');
    const tuitionReduction: TuitionReduction = {
      standardAmount: params.request.standardAmount,
      reducedAmount: params.request.reducedAmount,
      reason: params.request.reason,
      reasonCode: params.request.reasonCode,
      discountAccountId: params.request.discountAccountId,
      reducedBy: params.reviewedBy,
      reducedAt: updated.reviewedAt || new Date().toISOString(),
    };
    const next: Student = { ...student, tuitionReduction, academicYear: params.request.academicYear || student.academicYear };
    if (!isDemoLoginEnabled) {
      await updateDoc(doc(db, 'students', student.studentId), omitUndefined({ tuitionReduction, academicYear: next.academicYear }));
    }
    await generateRemainingTuitionForStudent(next);
  }
  if (isDemoLoginEnabled) {
    writeLocal(readLocal().map((row) => (row.id === updated.id ? updated : row)));
    return updated;
  }
  await updateDoc(doc(db, COLLECTION, updated.id), omitUndefined({
    status: updated.status,
    reviewedBy: updated.reviewedBy,
    reviewedAt: serverTimestamp(),
    note: updated.note,
  }));
  return updated;
}
