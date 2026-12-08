import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { getCurrentActorLabel } from './actor';
import { makeActorStamp } from './actorStamp';
import { writeActivity } from './activityLog';
import { feeKindForLineKeys } from './approvalRouting';
import { planCollection } from './feeDue';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { fetchAllFeeStructures, resolveClassFeeItems, tuitionFromItems } from './admissions';
import { ONLINE_PAYMENT_ACCOUNT_ID, recordCollection, recordFeeDiscount } from './ledger';
import { remainingTuitionMonths } from './tuitionMonths';
import { fetchStudents } from './students';
import { dhakaToday, omitUndefined, toIsoString } from './utils';
import type {
  FeeInstallment,
  InvoiceLineItem,
  InvoiceStatus,
  PaymentMethod,
  Student,
  StudentInvoice,
} from '../types';

const INVOICES_COLLECTION = 'studentInvoices';
const LOCAL_INVOICES_KEY = 'an-noor-student-invoices';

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

export function formatBillingMonth(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatBillingMonthLabel(billingMonth: string): string {
  const [year, month] = billingMonth.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-BD', { month: 'long', year: 'numeric' });
}

function localIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Due date = the 15th of the billing month (built as a plain string — the old
 * `new Date(...).toISOString()` shifted it to the 14th in UTC+6). An invoice raised
 * late in the month (e.g. a new admission on the 29th) gets at least 7 days, so it is
 * never "overdue" the moment it is created.
 */
export function computeDueDate(billingMonth: string, now: Date = new Date()): string {
  const fifteenth = `${billingMonth}-15`;
  const grace = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
  const graceIso = localIsoDate(grace);
  return graceIso > fifteenth && billingMonth <= localIsoDate(now).slice(0, 7) ? graceIso : fifteenth;
}

function normalizeInvoice(data: StudentInvoice): StudentInvoice {
  const paidAmount = Number(data.paidAmount) || 0;
  const totalAmount = Number(data.totalAmount) || 0;
  const discountAmount = Number(data.discountAmount) || 0;
  const settled = paidAmount + discountAmount;
  let status = data.status;
  if (status !== 'cancelled') {
    if (settled >= totalAmount && totalAmount > 0) status = 'paid';
    else if (settled > 0) status = 'partial';
    else if (data.dueDate && data.dueDate < new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)) status = 'overdue';
    else status = 'pending';
  }

  return {
    ...data,
    totalAmount,
    paidAmount,
    status,
    lineItems: Array.isArray(data.lineItems) ? data.lineItems : [],
    paymentApprovalStatus: data.paymentApprovalStatus,
    pendingPaymentAmount: Number(data.pendingPaymentAmount) || 0,
    generatedAt: toIsoString(data.generatedAt),
    paidAt: data.paidAt ? toIsoString(data.paidAt) : undefined,
    paymentRequestedAt: data.paymentRequestedAt ? toIsoString(data.paymentRequestedAt) : undefined,
    pendingPaymentNote: data.pendingPaymentNote ? String(data.pendingPaymentNote) : undefined,
    installments: normalizeInstallments(data.installments),
    dueDate: typeof data.dueDate === 'string' ? data.dueDate : toIsoString(data.dueDate).slice(0, 10),
    billingMonth: String(data.billingMonth ?? ''),
  };
}

function normalizeInstallments(value: StudentInvoice['installments']): FeeInstallment[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rows = value
    .filter((item) => item && typeof item === 'object' && item.id && item.receiptNumber)
    .map((item) => ({
      ...item,
      amount: Math.round((Number(item.amount) || 0) * 100) / 100,
      discountAmount: item.discountAmount ? Math.round(Number(item.discountAmount) * 100) / 100 : undefined,
      status: item.status === 'pending' || item.status === 'rejected' ? item.status : 'approved' as const,
      requestedAt: toIsoString(item.requestedAt),
      approvedAt: item.approvedAt ? toIsoString(item.approvedAt) : undefined,
      receivedOn: item.receivedOn ? String(item.receivedOn).slice(0, 10) : undefined,
    }));
  return rows.length ? rows : undefined;
}

function buildTuitionLineItem(amount: number, billingMonth: string): InvoiceLineItem {
  return {
    key: 'tuitionFee',
    label: `Tuition Fee — ${formatBillingMonthLabel(billingMonth)}`,
    amount,
  };
}

function invoiceHasTuition(invoice: StudentInvoice, billingMonth: string): boolean {
  return invoice.billingMonth === billingMonth && invoice.lineItems.some((item) => item.key === 'tuitionFee');
}

export async function fetchInvoices(filters?: {
  billingMonth?: string;
  studentId?: string;
  status?: InvoiceStatus;
}): Promise<StudentInvoice[]> {
  let invoices: StudentInvoice[];

  if (isDemoLoginEnabled) {
    invoices = readLocal<StudentInvoice[]>(LOCAL_INVOICES_KEY, []).map(normalizeInvoice);
  } else {
    await waitForAuthUser();
    // A studentId filter is pushed to Firestore so guardians (who may only read
    // their own children's invoices) get a query the rules can allow.
    const base = collection(db, INVOICES_COLLECTION);
    const snapshot = await getDocs(
      filters?.studentId ? query(base, where('studentId', '==', filters.studentId)) : query(base),
    );
    invoices = snapshot.docs.map((document) => normalizeInvoice(document.data() as StudentInvoice));
  }

  if (filters?.billingMonth) {
    invoices = invoices.filter((invoice) => invoice.billingMonth === filters.billingMonth);
  }
  if (filters?.studentId) {
    invoices = invoices.filter((invoice) => invoice.studentId === filters.studentId);
  }
  if (filters?.status) {
    invoices = invoices.filter((invoice) => invoice.status === filters.status);
  }

  return invoices.sort((a, b) => {
    const monthCmp = String(b.billingMonth ?? '').localeCompare(String(a.billingMonth ?? ''));
    if (monthCmp !== 0) return monthCmp;
    return toIsoString(b.generatedAt).localeCompare(toIsoString(a.generatedAt));
  });
}

async function generateInvoiceNumber(billingMonth: string): Promise<string> {
  const invoices = await fetchInvoices({ billingMonth });
  const monthKey = billingMonth.replace('-', '');
  const prefix = `INV-${monthKey}-`;
  const maxSeq = invoices
    .map((invoice) => invoice.invoiceNumber)
    .filter((number) => number.startsWith(prefix))
    .map((number) => parseInt(number.slice(prefix.length), 10))
    .filter((num) => !Number.isNaN(num))
    .reduce((max, num) => Math.max(max, num), 0);

  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

function generateReceiptNumber(): string {
  const now = new Date();
  const datePart = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10).replace(/-/g, '');
  const seq = String(now.getTime()).slice(-4);
  return `FEE-${datePart}-${seq}`;
}

async function saveInvoice(invoice: StudentInvoice, options?: { isNew?: boolean }): Promise<StudentInvoice> {
  const normalized = normalizeInvoice(invoice);

  if (isDemoLoginEnabled) {
    const all = readLocal<StudentInvoice[]>(LOCAL_INVOICES_KEY, []);
    const index = all.findIndex((item) => item.id === normalized.id);
    if (index >= 0) all[index] = normalized;
    else all.push(normalized);
    writeLocal(LOCAL_INVOICES_KEY, all);
    return normalized;
  }

  await waitForAuthUser();
  const payload = omitUndefined({
    ...normalized,
    feeKind: normalized.feeKind || feeKindForLineKeys((normalized.lineItems || []).map((item) => item.key)),
    hasConcession: normalized.hasConcession === true,
    generatedAt: options?.isNew ? serverTimestamp() : normalized.generatedAt,
    updatedBy: makeActorStamp(),
  } as Record<string, unknown>);
  await setDoc(doc(db, INVOICES_COLLECTION, normalized.id), payload, { merge: true });
  return normalized;
}

/** A student's special (reduced) monthly tuition, set at admission, overrides the class tuition. */
export function studentTuitionAmount(student: Student, classTuition: number): number {
  const reduced = student.tuitionReduction?.reducedAmount;
  return typeof reduced === 'number' && reduced >= 0 && reduced < classTuition ? reduced : classTuition;
}

function buildInvoiceForStudent(params: {
  student: Student;
  billingMonth: string;
  tuitionAmount: number;
  invoiceNumber: string;
  academicYear?: string;
}): StudentInvoice {
  const lineItems = [buildTuitionLineItem(params.tuitionAmount, params.billingMonth)];
  const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);

  return normalizeInvoice({
    id: generateId('inv'),
    invoiceNumber: params.invoiceNumber,
    studentId: params.student.studentId,
    studentName: params.student.name,
    className: params.student.class,
    section: params.student.section,
    shift: params.student.shift,
    guardianContact: params.student.guardianContact,
    billingMonth: params.billingMonth,
    academicYear: params.academicYear ?? params.billingMonth.slice(0, 4),
    lineItems,
    totalAmount,
    paidAmount: 0,
    status: 'pending',
    dueDate: computeDueDate(params.billingMonth),
    generatedAt: new Date().toISOString(),
    autoGenerated: true,
  });
}

export interface GenerateMonthlyTuitionResult {
  billingMonth: string;
  created: number;
  skipped: number;
  updated: number;
  invoices: StudentInvoice[];
}

export async function ensureMonthlyTuitionInvoices(billingMonth = formatBillingMonth()): Promise<GenerateMonthlyTuitionResult> {
  const [students, existingInvoices, structures] = await Promise.all([
    fetchStudents(),
    fetchInvoices({ billingMonth }),
    fetchAllFeeStructures(),
  ]);

  const activeStudents = students.filter((student) => student.status === 'Active');
  const createdInvoices: StudentInvoice[] = [];
  let skipped = 0;
  let updated = 0;

  for (const student of activeStudents) {
    const tuitionAmount = studentTuitionAmount(student, tuitionFromItems(resolveClassFeeItems(structures, student.class)));
    const existing = existingInvoices.find(
      (invoice) => invoiceHasTuition(invoice, billingMonth) && invoice.studentId === student.studentId,
    );

    if (existing) {
      if (existing.paidAmount > 0 || existing.status === 'cancelled' || existing.status === 'paid' || existing.paymentApprovalStatus === 'pending') {
        skipped += 1;
        continue;
      }

      const currentTuition = existing.lineItems.find((item) => item.key === 'tuitionFee')?.amount ?? 0;
      if (currentTuition === tuitionAmount) {
        skipped += 1;
        continue;
      }

      const lineItems = existing.lineItems.map((item) =>
        item.key === 'tuitionFee'
          ? { ...item, amount: tuitionAmount, label: `Tuition Fee — ${formatBillingMonthLabel(billingMonth)}` }
          : item,
      );
      const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);
      await saveInvoice(normalizeInvoice({ ...existing, lineItems, totalAmount }));
      updated += 1;
      continue;
    }

    const invoiceNumber = await generateInvoiceNumber(billingMonth);
    const invoice = buildInvoiceForStudent({
      student,
      billingMonth,
      tuitionAmount,
      invoiceNumber,
      academicYear: student.academicYear,
    });
    await saveInvoice(invoice, { isNew: true });
    createdInvoices.push(invoice);
  }

  return {
    billingMonth,
    created: createdInvoices.length,
    skipped,
    updated,
    invoices: createdInvoices,
  };
}

export async function syncClassTuitionInvoices(params: {
  className: string;
  tuitionAmount: number;
  billingMonth?: string;
}): Promise<{ created: number; updated: number; skippedPaid: number }> {
  const billingMonth = params.billingMonth ?? formatBillingMonth();
  const [students, existingInvoices] = await Promise.all([
    fetchStudents(),
    fetchInvoices({ billingMonth }),
  ]);

  const classStudents = students.filter(
    (student) =>
      student.status === 'Active' && student.class === params.className,
  );

  let created = 0;
  let updated = 0;
  let skippedPaid = 0;

  for (const student of classStudents) {
    const existing = existingInvoices.find(
      (invoice) => invoiceHasTuition(invoice, billingMonth) && invoice.studentId === student.studentId,
    );

    if (!existing) {
      const invoiceNumber = await generateInvoiceNumber(billingMonth);
      const invoice = buildInvoiceForStudent({
        student,
        billingMonth,
        tuitionAmount: studentTuitionAmount(student, params.tuitionAmount),
        invoiceNumber,
        academicYear: student.academicYear,
      });
      await saveInvoice(invoice, { isNew: true });
      created += 1;
      continue;
    }

    if (existing.paidAmount > 0 || existing.status === 'paid' || existing.status === 'cancelled' || existing.paymentApprovalStatus === 'pending') {
      skippedPaid += 1;
      continue;
    }

    const studentTuition = studentTuitionAmount(student, params.tuitionAmount);
    const currentTuition = existing.lineItems.find((item) => item.key === 'tuitionFee')?.amount ?? 0;
    if (currentTuition === studentTuition) continue;

    const lineItems = existing.lineItems.map((item) =>
      item.key === 'tuitionFee'
        ? { ...item, amount: studentTuition, label: `Tuition Fee — ${formatBillingMonthLabel(billingMonth)}` }
        : item,
    );
    const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);
    await saveInvoice(normalizeInvoice({ ...existing, lineItems, totalAmount }));
    updated += 1;
  }

  return { created, updated, skippedPaid };
}

/** Invoices for the rest of the academic year at the student's approved tuition. Existing months are left as they are. */
export async function generateRemainingTuitionForStudent(student: Student): Promise<number> {
  const year = student.academicYear || formatBillingMonth().slice(0, 4);
  const months = remainingTuitionMonths(year, `${formatBillingMonth()}-01`);
  const structures = await fetchAllFeeStructures();
  const tuitionAmount = studentTuitionAmount(student, tuitionFromItems(resolveClassFeeItems(structures, student.class)));
  const existing = await fetchInvoices({ studentId: student.studentId });
  let created = 0;
  for (const billingMonth of months) {
    if (existing.some((invoice) => invoice.studentId === student.studentId && invoiceHasTuition(invoice, billingMonth))) continue;
    const invoiceNumber = await generateInvoiceNumber(billingMonth);
    await saveInvoice(buildInvoiceForStudent({
      student,
      billingMonth,
      tuitionAmount,
      invoiceNumber,
      academicYear: year,
    }), { isNew: true });
    created += 1;
  }
  return created;
}

export interface CreateManualInvoiceInput {
  studentId: string;
  billingMonth: string;
  lineItems: InvoiceLineItem[];
  /** Defaults to the 15th of the billing month */
  dueDate?: string;
  note?: string;
}

/**
 * Builds a one-off invoice for anything outside monthly tuition — exam fee, books,
 * khata, dress and so on. Each line can carry a quantity (e.g. 3 khata × ৳60).
 */
export async function createManualInvoice(input: CreateManualInvoiceInput): Promise<StudentInvoice> {
  const students = await fetchStudents();
  const student = students.find((item) => item.studentId === input.studentId);
  if (!student) throw new Error('Student not found.');

  const lineItems = input.lineItems
    .filter((item) => item.label.trim() && item.amount > 0)
    .map((item) => ({
      ...item,
      label: item.label.trim(),
      amount: Math.round(item.amount * 100) / 100,
    }));

  if (lineItems.length === 0) throw new Error('অন্তত একটি item ও amount দিন।');

  const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);
  if (totalAmount <= 0) throw new Error('Invoice amount must be greater than zero.');

  const invoiceNumber = await generateInvoiceNumber(input.billingMonth);
  const invoice = normalizeInvoice({
    id: generateId('inv'),
    invoiceNumber,
    studentId: student.studentId,
    studentName: student.name,
    className: student.class,
    section: student.section,
    guardianContact: student.guardianContact,
    billingMonth: input.billingMonth,
    academicYear: student.academicYear ?? input.billingMonth.slice(0, 4),
    lineItems,
    totalAmount,
    paidAmount: 0,
    status: 'pending',
    dueDate: input.dueDate || computeDueDate(input.billingMonth),
    generatedAt: new Date().toISOString(),
    autoGenerated: false,
    note: input.note?.trim() || undefined,
    createdBy: getCurrentActorLabel('Accounts Department'),
  });

  return saveInvoice(invoice, { isNew: true });
}

export async function recordInvoicePayment(params: {
  invoiceId: string;
  amount: number;
  accountId: string;
  paymentMethod: PaymentMethod;
  /** Deposit slip / transaction number for bank & mobile payments */
  reference?: string;
  gatewayRef?: string;
  gatewayProvider?: StudentInvoice['gatewayProvider'];
  discountAmount?: number;
  discountReason?: string;
  discountAccountId?: string;
  note?: string;
}): Promise<StudentInvoice> {
  const invoices = await fetchInvoices();
  const invoice = invoices.find((item) => item.id === params.invoiceId);
  if (!invoice) throw new Error('Invoice not found.');
  if (invoice.status === 'cancelled') throw new Error('Cancelled invoice cannot be paid.');
  const discount = Number(params.discountAmount) || 0;
  const plan = planCollection(invoice, params.amount, discount);
  if (plan.ok === false) {
    const remaining = invoice.totalAmount - invoice.paidAmount - (invoice.discountAmount || 0);
    if (plan.code === 'over') throw new Error(`Payment exceeds due amount. Remaining: ৳ ${remaining.toLocaleString('en-BD')}`);
    throw new Error('Payment amount must be greater than zero.');
  }

  const paidAmount = invoice.paidAmount + plan.cash;
  const receivedOn = dhakaToday();
  const clock = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(11, 19);
  const receivedAt = `${receivedOn}T${clock}+06:00`;
  const receiptNumber = generateReceiptNumber();
  const installment: FeeInstallment = {
    id: generateId('ins'),
    amount: plan.cash,
    discountAmount: plan.discount || undefined,
    receiptNumber,
    accountId: params.accountId,
    paymentMethod: params.paymentMethod,
    reference: params.reference,
    note: params.note?.trim() || undefined,
    status: 'approved',
    requestedAt: invoice.paymentRequestedAt || receivedAt,
    requestedBy: invoice.paymentRequestedBy,
    approvedAt: receivedAt,
    receivedOn,
  };
  const updated = normalizeInvoice({
    ...invoice,
    paidAmount,
    discountAmount: (invoice.discountAmount || 0) + plan.discount,
    discountReason: params.discountReason || invoice.discountReason,
    discountAccountId: params.discountAccountId || invoice.discountAccountId,
    hasConcession: plan.discount > 0 || invoice.hasConcession,
    receiptNumber,
    installments: [...(invoice.installments ?? []), installment],
    paidAt: plan.dueAfter <= 0 ? receivedAt : invoice.paidAt,
    paymentMethod: params.paymentMethod,
    paymentAccountId: params.accountId,
    paymentReference: params.reference ?? invoice.paymentReference,
    gatewayRef: params.gatewayRef ?? invoice.gatewayRef,
    gatewayProvider: params.gatewayProvider ?? invoice.gatewayProvider,
    paymentApprovalStatus: 'approved',
    pendingPaymentAmount: 0,
    pendingPaymentAccountId: '',
    pendingPaymentMethod: undefined,
    pendingPaymentReference: '',
    pendingPaymentNote: '',
  });

  const ledgerNote = params.gatewayRef
    ? `Gateway ref: ${params.gatewayRef}`
    : params.reference
      ? `Ref: ${params.reference}`
      : undefined;

  if (plan.cash > 0) await recordCollection({
    accountId: params.accountId,
    amount: plan.cash,
    reference: `Fee Payment — ${invoice.invoiceNumber} (${invoice.studentName})`,
    relatedId: invoice.id,
    relatedType: 'invoice',
    note: ledgerNote,
    date: receivedAt,
  });
  if (plan.discount > 0) {
    await recordFeeDiscount({
      gross: plan.cash + plan.discount,
      discount: plan.discount,
      net: plan.cash,
      discountAccountId: params.discountAccountId,
      reference: `Fee Payment — ${invoice.invoiceNumber} (${invoice.studentName})`,
      relatedId: invoice.id,
      date: receivedAt,
    });
  }

  const saved = await saveInvoice(updated);
  if (saved.status === 'paid' && saved.lineItems.some((item) => item.key === 'reEnrollmentFee')) {
    try {
      const { settlePaidReEnrollment } = await import('./reEnrollment');
      await settlePaidReEnrollment(saved.id);
    } catch (error) {
      console.error('[re-enrollment settle]', error);
    }
  }
  return saved;
}

export async function markInvoicePaidAtSchool(params: {
  invoiceId: string;
  accountId: string;
  paymentMethod: Exclude<PaymentMethod, 'gateway' | 'online'>;
  /** Deposit slip / transaction number when the money went into a bank or MFS account */
  reference?: string;
  requestedBy?: string;
  /** Cash collected now. Omit to collect the full remaining due (after any discount). */
  amount?: number;
  note?: string;
  discountAmount?: number;
  discountReason?: string;
  discountAccountId?: string;
}): Promise<StudentInvoice> {
  const invoices = await fetchInvoices();
  const invoice = invoices.find((item) => item.id === params.invoiceId);
  if (!invoice) throw new Error('Invoice not found.');
  if (invoice.status === 'paid') throw new Error('Invoice already paid.');
  if (invoice.status === 'cancelled') throw new Error('Cancelled invoice cannot be paid.');
  if (invoice.paymentApprovalStatus === 'pending') {
    throw new Error('এই জমা ইতিমধ্যে অনুমোদনের অপেক্ষায়।');
  }
  if (!params.accountId) throw new Error('Receiving account select করুন।');

  const discount = Math.max(0, Number(params.discountAmount) || 0);
  const due = invoice.totalAmount - invoice.paidAmount - (invoice.discountAmount || 0);
  const requested = params.amount === undefined ? Math.max(0, due - discount) : Number(params.amount);
  const plan = planCollection(invoice, requested, discount);
  if (plan.ok === false) {
    if (due <= 0) throw new Error('This invoice is already paid.');
    if (plan.code === 'over' && discount > due) throw new Error('ছাড় বকেয়া টাকার চেয়ে বেশি।');
    if (plan.code === 'over') throw new Error(`Payment exceeds due amount. Remaining: ৳ ${due.toLocaleString('en-BD')}`);
    throw new Error('Payment amount must be greater than zero.');
  }
  if (plan.discount > 0 && !params.discountReason?.trim()) throw new Error('ছাড়ের কারণ লিখুন');
  if (plan.discount > 0 && !params.discountAccountId) throw new Error('ছাড় কোন খাতে যাবে, অ্যাকাউন্ট বেছে নিন');

  return saveInvoice(
    normalizeInvoice({
      ...invoice,
      paymentApprovalStatus: 'pending',
      pendingPaymentAmount: plan.cash,
      pendingPaymentNote: params.note?.trim() || undefined,
      pendingPaymentAccountId: params.accountId,
      pendingPaymentMethod: params.paymentMethod,
      pendingPaymentReference: params.reference?.trim() || undefined,
      pendingDiscountAmount: discount || undefined,
      pendingDiscountReason: params.discountReason?.trim() || undefined,
      pendingDiscountAccountId: params.discountAccountId,
      hasConcession: discount > 0 || invoice.hasConcession === true,
      paymentRequestedAt: new Date().toISOString(),
      paymentRequestedBy: params.requestedBy ?? getCurrentActorLabel('Accounts Department'),
    }),
  );
}

export async function reviewInvoicePayment(params: {
  invoice: StudentInvoice;
  action: 'approved' | 'rejected';
  reviewedBy: string;
  note?: string;
}): Promise<StudentInvoice> {
  if (params.invoice.paymentApprovalStatus !== 'pending') {
    throw new Error('This invoice payment is not pending Principal approval.');
  }

  const pendingCash = params.invoice.pendingPaymentAmount || 0;
  const pendingDiscount = params.invoice.pendingDiscountAmount || 0;
  const amount = pendingCash > 0 || pendingDiscount > 0
    ? pendingCash
    : params.invoice.totalAmount - params.invoice.paidAmount;
  let saved: StudentInvoice;
  if (params.action === 'rejected') {
    saved = await saveInvoice(
      normalizeInvoice({
        ...params.invoice,
        paymentApprovalStatus: 'rejected',
        pendingPaymentAmount: 0,
        pendingPaymentAccountId: '',
        pendingPaymentMethod: undefined,
        pendingPaymentReference: '',
        pendingPaymentNote: '',
      }),
    );
  } else {
    const accountId = params.invoice.pendingPaymentAccountId;
    const paymentMethod = params.invoice.pendingPaymentMethod ?? 'cash';
    if (!accountId) throw new Error('Payment account missing on this invoice request.');
    saved = await recordInvoicePayment({
      invoiceId: params.invoice.id,
      amount,
      accountId,
      paymentMethod: paymentMethod === 'gateway' || paymentMethod === 'online' ? 'cash' : paymentMethod,
      reference: params.invoice.pendingPaymentReference,
      note: params.invoice.pendingPaymentNote,
      discountAmount: params.invoice.pendingDiscountAmount,
      discountReason: params.invoice.pendingDiscountReason,
      discountAccountId: params.invoice.pendingDiscountAccountId,
    });
  }
  await writeActivity({
    action: params.action === 'approved' ? 'approve' : 'reject',
    entity: 'invoice',
    entityId: params.invoice.id,
    amount,
    summary: params.invoice.invoiceNumber,
  });
  return saved;
}

export function computeInvoiceStats(invoices: StudentInvoice[]) {
  const pending = invoices.filter((invoice) => invoice.status === 'pending' || invoice.status === 'overdue' || invoice.status === 'partial');
  const paid = invoices.filter((invoice) => invoice.status === 'paid');
  const totalDue = pending.reduce((sum, invoice) => sum + Math.max(0, invoice.totalAmount - invoice.paidAmount - (invoice.discountAmount || 0)), 0);
  const totalCollected = paid.reduce((sum, invoice) => sum + invoice.totalAmount, 0);

  return {
    pendingCount: pending.length,
    paidCount: paid.length,
    totalDue,
    totalCollected,
  };
}

export async function cancelInvoice(invoiceId: string): Promise<StudentInvoice> {
  const invoices = await fetchInvoices();
  const invoice = invoices.find((item) => item.id === invoiceId);
  if (!invoice) throw new Error('Invoice not found.');
  if (invoice.paidAmount > 0) throw new Error('Paid invoice cannot be cancelled.');

  const updated = normalizeInvoice({ ...invoice, status: 'cancelled' });

  if (isDemoLoginEnabled) {
    return saveInvoice(updated);
  }

  await waitForAuthUser();
  await updateDoc(doc(db, INVOICES_COLLECTION, invoiceId), { status: 'cancelled' });
  return updated;
}
