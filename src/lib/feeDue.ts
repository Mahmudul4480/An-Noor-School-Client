import type { FeeInstallment, StudentInvoice } from '../types';

export type AdmissionPaymentStatus = 'paid' | 'partial';

export function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/**
 * Split an admission total into what was received today and what stays due.
 * A missing paid amount means the guardian paid the full total (older forms).
 * Paying 0 is allowed: the whole total stays due.
 */
export function splitAdmissionPayment(grandTotal: number, paidInput?: number | null): {
  paidAmount: number;
  dueAmount: number;
  paymentStatus: AdmissionPaymentStatus;
} {
  const total = roundMoney(Math.max(0, grandTotal));
  const raw = paidInput === undefined || paidInput === null ? total : Number(paidInput);
  if (!Number.isFinite(raw) || raw < 0) {
    throw new Error('জমার টাকার পরিমাণ সঠিক নয়।');
  }
  if (raw > total + 0.001) {
    throw new Error('জমার টাকা মোট টাকার (Grand Total) চেয়ে বেশি হতে পারে না।');
  }
  const paidAmount = roundMoney(raw);
  const dueAmount = roundMoney(Math.max(0, total - paidAmount));
  return {
    paidAmount,
    dueAmount,
    paymentStatus: dueAmount > 0 ? 'partial' : 'paid',
  };
}

/**
 * Older admissions with neither paidAmount nor dueAmount are fully paid.
 * A stored dueAmount without paidAmount is still a due (nothing was recorded as received).
 * When paidAmount is present, it wins and the due is whatever remains of the total.
 */
export function resolvedAdmissionPayment(admission: {
  grandTotal?: number;
  paidAmount?: number | null;
  dueAmount?: number | null;
}): { paidAmount: number; dueAmount: number; paymentStatus: AdmissionPaymentStatus } {
  const grand = roundMoney(Math.max(0, Number(admission.grandTotal) || 0));
  if (admission.paidAmount === undefined || admission.paidAmount === null) {
    if (admission.dueAmount === undefined || admission.dueAmount === null) {
      return { paidAmount: grand, dueAmount: 0, paymentStatus: 'paid' };
    }
    const dueAmount = roundMoney(Math.max(0, Number(admission.dueAmount) || 0));
    const total = Math.max(grand, dueAmount);
    return {
      paidAmount: roundMoney(Math.max(0, total - dueAmount)),
      dueAmount,
      paymentStatus: dueAmount > 0 ? 'partial' : 'paid',
    };
  }
  const total = grand;
  const paidAmount = roundMoney(Math.max(0, Math.min(total, Number(admission.paidAmount) || 0)));
  const dueAmount = roundMoney(Math.max(0, total - paidAmount));
  return { paidAmount, dueAmount, paymentStatus: dueAmount > 0 ? 'partial' : 'paid' };
}

export function invoiceDue(invoice: {
  totalAmount: number;
  paidAmount: number;
  discountAmount?: number;
}): number {
  return roundMoney(Math.max(0, invoice.totalAmount - (Number(invoice.paidAmount) || 0) - (Number(invoice.discountAmount) || 0)));
}

export type CollectionPlan =
  | { ok: true; cash: number; discount: number; dueAfter: number }
  | { ok: false; code: 'invalid' | 'over' | 'zero' };

/**
 * Plan one collection against the live due.
 * Cash of 0 is allowed only when a discount settles part of the due (the existing concession rule).
 * Otherwise the amount must be greater than 0 and not more than the due.
 */
export function planCollection(
  invoice: { totalAmount: number; paidAmount: number; discountAmount?: number },
  cashInput: number,
  discountInput = 0,
): CollectionPlan {
  const due = invoiceDue(invoice);
  const cash = roundMoney(Number(cashInput));
  const discount = roundMoney(Number(discountInput) || 0);
  if (!Number.isFinite(cash) || cash < 0 || !Number.isFinite(discount) || discount < 0) {
    return { ok: false, code: 'invalid' };
  }
  if (cash + discount > due + 0.001) return { ok: false, code: 'over' };
  if (cash <= 0 && discount <= 0) return { ok: false, code: 'zero' };
  return { ok: true, cash, discount, dueAfter: roundMoney(Math.max(0, due - cash - discount)) };
}

export interface CashEvent {
  date: string;
  amount: number;
  accountId?: string;
  method?: string;
}

/**
 * Money that actually arrived, on the date it was approved.
 * Pending collections and the unpaid due are not events.
 * Invoices with no installment history (older records) count paidAmount once, on paidAt, and only when fully paid.
 */
export function invoiceCashEvents(invoice: {
  status: string;
  paidAmount: number;
  paidAt?: string;
  generatedAt?: string;
  paymentAccountId?: string;
  paymentMethod?: string;
  installments?: FeeInstallment[];
}): CashEvent[] {
  if (invoice.status === 'cancelled') return [];
  const approved = (invoice.installments ?? []).filter((item) => item.status === 'approved' && item.amount > 0);
  if (approved.length) {
    const events: CashEvent[] = approved
      .map((item) => ({
        date: (item.receivedOn || item.approvedAt || item.requestedAt || '').slice(0, 10),
        amount: roundMoney(item.amount),
        accountId: item.accountId,
        method: item.paymentMethod,
      }))
      .filter((item) => item.date.length >= 10);
    const covered = events.reduce((sum, event) => sum + event.amount, 0);
    const prior = roundMoney((Number(invoice.paidAmount) || 0) - covered);
    if (prior > 0.009) {
      const date = (invoice.generatedAt || events[0]?.date || '').slice(0, 10);
      if (date) {
        events.unshift({
          date,
          amount: prior,
          accountId: invoice.paymentAccountId,
          method: invoice.paymentMethod,
        });
      }
    }
    return events;
  }
  if (invoice.status === 'paid' && invoice.paidAmount > 0) {
    const date = (invoice.paidAt || invoice.generatedAt || '').slice(0, 10);
    if (!date) return [];
    return [{
      date,
      amount: roundMoney(invoice.paidAmount),
      accountId: invoice.paymentAccountId,
      method: invoice.paymentMethod,
    }];
  }
  return [];
}

export function cashOnDate(events: CashEvent[], date: string): number {
  return roundMoney(events.filter((event) => event.date.slice(0, 10) === date).reduce((sum, event) => sum + event.amount, 0));
}

export function cashInRange(events: CashEvent[], from: string, to: string): number {
  return roundMoney(
    events
      .filter((event) => event.date.slice(0, 10) >= from && event.date.slice(0, 10) <= to)
      .reduce((sum, event) => sum + event.amount, 0),
  );
}

export function outstandingDue(
  invoices: Pick<StudentInvoice, 'studentId' | 'status' | 'totalAmount' | 'paidAmount' | 'discountAmount'>[],
  studentId: string,
): number {
  return roundMoney(
    invoices
      .filter((invoice) => invoice.studentId === studentId && invoice.status !== 'cancelled' && invoice.status !== 'paid')
      .reduce((sum, invoice) => sum + invoiceDue(invoice), 0),
  );
}

/** Remaining due immediately after a given approved installment, ignoring later ones. */
export function dueAfterInstallment(
  invoice: Pick<StudentInvoice, 'totalAmount' | 'installments'>,
  installmentId: string,
): number {
  const approved = (invoice.installments ?? []).filter((item) => item.status === 'approved');
  const index = approved.findIndex((item) => item.id === installmentId);
  const slice = index >= 0 ? approved.slice(0, index + 1) : approved;
  const settled = slice.reduce((sum, item) => sum + item.amount + (item.discountAmount || 0), 0);
  return roundMoney(Math.max(0, invoice.totalAmount - settled));
}
