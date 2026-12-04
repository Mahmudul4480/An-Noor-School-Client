import React from 'react';
import { ensureStatementAccounts, fetchAccounts } from '../../lib/ledger';
import { FEE_DISCOUNT_ACCOUNT_ID } from '../../lib/feeRecognition';
import { fetchAllFeeStructures, resolveClassFeeItems, tuitionFromItems } from '../../lib/admissions';
import { fetchAdmissions } from '../../lib/admissions';
import { DISCOUNT_REASONS, composeDiscountReason, discountReasonError } from '../../lib/discountReasons';
import { fetchStudents } from '../../lib/students';
import { fetchTuitionReductionRequests, requestTuitionReduction, reviewTuitionReduction, type TuitionReductionRequest } from '../../lib/tuitionReductions';
import { formatAccountLabel } from '../../lib/accountLabel';
import { isOwnerLevel, readStoredRole } from '../../lib/roles';
import { getCurrentActorLabel } from '../../lib/actor';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import type { Admission, LedgerAccount, Student } from '../../types';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };
const STATUS: Record<string, string> = { pending: 'অপেক্ষমাণ', approved: 'অনুমোদিত', rejected: 'বাতিল' };

export function TuitionReductionPanel() {
  const owner = isOwnerLevel(readStoredRole());
  const [requests, setRequests] = React.useState<TuitionReductionRequest[]>([]);
  const [admissions, setAdmissions] = React.useState<Admission[]>([]);
  const [students, setStudents] = React.useState<Student[]>([]);
  const [accounts, setAccounts] = React.useState<LedgerAccount[]>([]);
  const [studentId, setStudentId] = React.useState('');
  const [reduced, setReduced] = React.useState('');
  const [reasonCode, setReasonCode] = React.useState('');
  const [reasonNote, setReasonNote] = React.useState('');
  const [accountId, setAccountId] = React.useState('');
  const [standard, setStandard] = React.useState(0);
  const [bad, setBad] = React.useState('');

  const load = React.useCallback(async () => {
    await ensureStatementAccounts().catch(() => undefined);
    const [rows, people, books, admissionRows] = await Promise.all([
      fetchTuitionReductionRequests(),
      fetchStudents(),
      fetchAccounts(),
      fetchAdmissions(),
    ]);
    setRequests(rows);
    setStudents(people.filter((student) => student.status === 'Active'));
    setAccounts(books.filter((account) => account.type === 'nominal' || account.id === FEE_DISCOUNT_ACCOUNT_ID));
    setAdmissions(admissionRows.filter((admission) => admission.tuitionReduction));
    setAccountId((prev) => prev || FEE_DISCOUNT_ACCOUNT_ID);
  }, []);

  React.useEffect(() => { load().catch((error) => showToast('error', 'টিউশন ফি কমানো', userErrorMessage(error))); }, [load]);

  React.useEffect(() => {
    const student = students.find((item) => item.studentId === studentId);
    if (!student) { setStandard(0); return; }
    fetchAllFeeStructures()
      .then((structures) => setStandard(tuitionFromItems(resolveClassFeeItems(structures, student.class))))
      .catch(() => setStandard(student.tuitionReduction?.standardAmount ?? 0));
  }, [studentId, students]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const student = students.find((item) => item.studentId === studentId);
    const amount = Number(reduced);
    const reasonProblem = discountReasonError(reasonCode, reasonNote);
    if (!student) { setBad('student'); showToast('error', 'শিক্ষার্থী বেছে নিন'); return; }
    if (!Number.isFinite(amount) || amount < 0 || amount >= standard) {
      setBad('reduced');
      showToast('error', 'কমানো টিউশন নিয়মিত ফির চেয়ে কম হতে হবে');
      return;
    }
    if (reasonProblem) { setBad('reason'); showToast('error', reasonProblem); return; }
    if (!accountId) { setBad('account'); showToast('error', 'ছাড়ের খাত বেছে নিন'); return; }
    setBad('');
    try {
      await requestTuitionReduction({
        studentId: student.studentId,
        studentName: student.name,
        className: student.class,
        academicYear: student.academicYear || String(new Date().getFullYear()),
        standardAmount: standard,
        reducedAmount: amount,
        reason: composeDiscountReason(reasonCode, reasonNote),
        reasonCode,
        discountAccountId: accountId,
        requestedBy: getCurrentActorLabel('Accounts'),
      });
      showToast('success', 'অনুরোধ প্রিন্সিপালের কাছে গেছে');
      setReduced('');
      await load();
    } catch (error) {
      showToast('error', 'টিউশন ফি কমানো', userErrorMessage(error));
    }
  };

  const review = async (request: TuitionReductionRequest, action: 'approved' | 'rejected') => {
    try {
      await reviewTuitionReduction({ request, action, reviewedBy: getCurrentActorLabel('Principal') });
      showToast('success', action === 'approved' ? 'অনুমোদিত। বাকি মাসের বিল নতুন টাকায় তৈরি হয়েছে' : 'বাতিল করা হয়েছে');
      await load();
    } catch (error) {
      showToast('error', 'অনুমোদন', userErrorMessage(error));
    }
  };

  const discountAccounts = accounts.length ? accounts : [{ id: FEE_DISCOUNT_ACCOUNT_ID, name: 'ছাড়', type: 'nominal' as const, openingBalance: 0, createdAt: '' }];

  return (
    <div className="space-y-6" style={bn}>
      <div>
        <h3 className="text-lg font-black text-school-blue">টিউশন ফি কমানো</h3>
        <p className="text-xs text-school-muted">ছাড় ও কমানো ফি প্রিন্সিপাল বা ম্যানেজিং পার্টনার অনুমোদন করেন। অনুমোদনের পর সেই শিক্ষাবর্ষের বাকি মাসের বিল কমানো টাকায় তৈরি হয়।</p>
      </div>
      <form onSubmit={submit} className="bg-white rounded-3xl border p-5 grid md:grid-cols-2 gap-3">
        <label className="text-xs font-bold">শিক্ষার্থী
          <select id="field-student" value={studentId} onChange={(event) => setStudentId(event.target.value)} className={`mt-1 w-full border rounded-xl px-3 py-2 ${bad === 'student' ? 'border-red-500 bg-red-50' : ''}`}>
            <option value="">বেছে নিন</option>
            {students.map((student) => <option key={student.studentId} value={student.studentId}>{student.name} — {student.studentId}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">নিয়মিত টিউশন ৳ {standard.toLocaleString('en-BD')}
          <input id="field-reduced" value={reduced} onChange={(event) => setReduced(event.target.value)} placeholder="যেমন 4500" className={`mt-1 w-full border rounded-xl px-3 py-2 ${bad === 'reduced' ? 'border-red-500 bg-red-50' : ''}`} />
        </label>
        <label className="text-xs font-bold">কারণ
          <select id="field-reason" value={reasonCode} onChange={(event) => setReasonCode(event.target.value)} className={`mt-1 w-full border rounded-xl px-3 py-2 ${bad === 'reason' ? 'border-red-500 bg-red-50' : ''}`}>
            <option value="">বেছে নিন</option>
            {DISCOUNT_REASONS.map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">ছাড়ের খাত
          <select id="field-account" value={accountId} onChange={(event) => setAccountId(event.target.value)} className={`mt-1 w-full border rounded-xl px-3 py-2 ${bad === 'account' ? 'border-red-500 bg-red-50' : ''}`}>
            {discountAccounts.map((account) => <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>)}
          </select>
        </label>
        {reasonCode === 'other' && (
          <label className="text-xs font-bold md:col-span-2">অন্যান্য কারণ
            <input value={reasonNote} onChange={(event) => setReasonNote(event.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2" />
          </label>
        )}
        <button type="submit" className="md:col-span-2 py-3 rounded-xl bg-school-blue text-white font-black">অনুরোধ পাঠান</button>
      </form>
      <section className="bg-white rounded-3xl border p-5 space-y-3">
        <h4 className="font-black text-school-blue">অনুরোধ ও ভর্তির সময় কমানো ফি</h4>
        {[...requests.map((request) => ({
          id: request.id,
          title: request.studentName,
          detail: `৳ ${request.standardAmount.toLocaleString('en-BD')} → ৳ ${request.reducedAmount.toLocaleString('en-BD')} · ${request.reason}`,
          status: request.status,
          request,
        })), ...admissions.map((admission) => ({
          id: admission.id,
          title: `${admission.studentName} (ভর্তি)`,
          detail: `৳ ${admission.tuitionReduction?.standardAmount.toLocaleString('en-BD')} → ৳ ${admission.tuitionReduction?.reducedAmount.toLocaleString('en-BD')} · ${admission.tuitionReduction?.reason}`,
          status: admission.status === 'approved' ? 'approved' : admission.status === 'rejected' ? 'rejected' : 'pending',
          request: null as TuitionReductionRequest | null,
        }))].map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 border rounded-2xl p-3">
            <div>
              <p className="font-bold">{row.title}</p>
              <p className="text-xs text-school-muted">{row.detail}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black">{STATUS[row.status] ?? row.status}</span>
              {owner && row.request?.status === 'pending' && (
                <>
                  <button type="button" onClick={() => review(row.request!, 'approved')} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black">অনুমোদন</button>
                  <button type="button" onClick={() => review(row.request!, 'rejected')} className="px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-black">বাতিল</button>
                </>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
