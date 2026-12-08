import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { recognitionLegs } from '../src/lib/feeRecognition.ts';
import {
  cashOnDate,
  invoiceCashEvents,
  invoiceDue,
  outstandingDue,
  planCollection,
  resolvedAdmissionPayment,
  splitAdmissionPayment,
} from '../src/lib/feeDue.ts';
import type { FeeInstallment, StudentInvoice } from '../src/types.ts';

const installment = (partial: Partial<FeeInstallment> & Pick<FeeInstallment, 'id' | 'amount' | 'receivedOn'>): FeeInstallment => ({
  receiptNumber: partial.receiptNumber ?? `RCP-${partial.id}`,
  accountId: partial.accountId ?? 'cash',
  paymentMethod: partial.paymentMethod ?? 'cash',
  status: partial.status ?? 'approved',
  requestedAt: partial.requestedAt ?? `${partial.receivedOn}T06:09:00+06:00`,
  ...partial,
});

describe('admission partial payment', () => {
  it('defaults a blank payment to the full total and allows zero paid', () => {
    assert.deepEqual(splitAdmissionPayment(12500), { paidAmount: 12500, dueAmount: 0, paymentStatus: 'paid' });
    assert.deepEqual(splitAdmissionPayment(12500, 5000), { paidAmount: 5000, dueAmount: 7500, paymentStatus: 'partial' });
    assert.deepEqual(splitAdmissionPayment(12500, 0), { paidAmount: 0, dueAmount: 12500, paymentStatus: 'partial' });
  });

  it('rejects a negative amount and a payment above the total', () => {
    assert.throws(() => splitAdmissionPayment(1000, -1), /সঠিক নয়/);
    assert.throws(() => splitAdmissionPayment(1000, 1000.01), /চেয়ে বেশি/);
  });

  it('treats an old admission with no paid or due fields as fully paid', () => {
    assert.deepEqual(resolvedAdmissionPayment({ grandTotal: 8000 }), {
      paidAmount: 8000,
      dueAmount: 0,
      paymentStatus: 'paid',
    });
  });

  it('keeps a stored due when the paid amount was never written', () => {
    const money = resolvedAdmissionPayment({ grandTotal: 0, dueAmount: 500 });
    assert.equal(money.dueAmount, 500);
    assert.equal(money.paymentStatus, 'partial');
  });
});

describe('later installments', () => {
  const bill = { totalAmount: 7500, paidAmount: 0, discountAmount: 0 };

  it('collects part of the due, then the rest, and refuses more than the due', () => {
    const first = planCollection(bill, 2000, 0);
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.dueAfter, 5500);
    const second = planCollection({ ...bill, paidAmount: first.cash }, 5500, 0);
    assert.equal(second.ok && second.dueAfter, 0);
    const extra = planCollection({ ...bill, paidAmount: 7500 }, 1, 0);
    assert.deepEqual(extra, { ok: false, code: 'over' });
  });

  it('allows 0 cash only when a discount settles some of the due', () => {
    assert.equal(planCollection(bill, 0, 0).ok, false);
    const waived = planCollection(bill, 0, 500);
    assert.equal(waived.ok && waived.dueAfter, 7000);
  });

  it('counts each approved installment on its own date and never the unpaid due', () => {
    const invoice = {
      status: 'partial',
      paidAmount: 4500,
      totalAmount: 7500,
      generatedAt: '2026-12-01T04:00:00.000Z',
      installments: [
        installment({ id: 'a', amount: 2000, receivedOn: '2026-12-02' }),
        installment({ id: 'b', amount: 2500, receivedOn: '2026-12-08', status: 'approved' }),
        installment({ id: 'c', amount: 900, receivedOn: '2026-12-08', status: 'pending' }),
      ],
    } satisfies Partial<StudentInvoice> & { installments: FeeInstallment[] };
    const events = invoiceCashEvents(invoice);
    assert.equal(cashOnDate(events, '2026-12-02'), 2000);
    assert.equal(cashOnDate(events, '2026-12-08'), 2500);
    assert.equal(cashOnDate(events, '2026-12-01'), 0);
    assert.equal(events.reduce((sum, event) => sum + event.amount, 0), 4500);
    assert.equal(invoiceDue({ totalAmount: 7500, paidAmount: 4500 }), 3000);
  });

  it('still counts a fully paid invoice that has no installment history', () => {
    const events = invoiceCashEvents({
      status: 'paid',
      paidAmount: 3000,
      paidAt: '2026-11-20T06:09:00+06:00',
      generatedAt: '2026-11-01T00:00:00.000Z',
    });
    assert.deepEqual(events.map((event) => event.amount), [3000]);
    assert.equal(events[0].date, '2026-11-20');
  });
});

describe('dues and day-close cash', () => {
  it('warns re-enrollment with the live outstanding due', () => {
    const due = outstandingDue([
      { studentId: 'S1', status: 'partial', totalAmount: 1000, paidAmount: 400, discountAmount: 0 },
      { studentId: 'S1', status: 'paid', totalAmount: 500, paidAmount: 500 },
      { studentId: 'S2', status: 'pending', totalAmount: 200, paidAmount: 0 },
    ], 'S1');
    assert.equal(due, 600);
  });

  it('recognizes only the cash received today, not the unpaid due', () => {
    const legs = recognitionLegs({ gross: 10000, discount: 0, net: 4000 });
    assert.equal(legs.net, 4000);
    assert.equal(legs.gross, 4000);
    const scaled = recognitionLegs({ gross: 10000, discount: 2000, net: 4000 });
    assert.equal(scaled.net, 4000);
    assert.ok(scaled.gross < 10000);
  });
});
