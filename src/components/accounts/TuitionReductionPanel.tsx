import React from 'react';
import { Send } from 'lucide-react';
import { ensureStatementAccounts, fetchAccounts } from '../../lib/ledger';
import { FEE_DISCOUNT_ACCOUNT_ID } from '../../lib/feeRecognition';
import { fetchAllFeeStructures, resolveClassFeeItems, tuitionFromItems, fetchAdmissions } from '../../lib/admissions';
import { DISCOUNT_REASONS, composeDiscountReason, discountReasonError } from '../../lib/discountReasons';
import { fetchStudents } from '../../lib/students';
import { fetchTuitionReductionRequests, requestTuitionReduction, reviewTuitionReduction, type TuitionReductionRequest } from '../../lib/tuitionReductions';
import { formatAccountLabel } from '../../lib/accountLabel';
import { isOwnerLevel, readStoredRole } from '../../lib/roles';
import { getCurrentActorLabel } from '../../lib/actor';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { useT } from '../../i18n';
import type { DictKey } from '../../i18n/en';
import type { Admission, LedgerAccount, Student } from '../../types';
import { bnFont, fieldBad, fieldInput, fieldLabel, goldButton, ghostButton, kicker, panelCard, panelTitle } from './panelChrome';

const STATUS_KEY: Record<string, DictKey> = {
  pending: 'status.pending',
  approved: 'status.approved',
  rejected: 'status.rejected',
};

export function TuitionReductionPanel() {
  const { t, n } = useT();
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

  React.useEffect(() => { load().catch((error) => showToast('error', t('tuition.title'), userErrorMessage(error))); }, [load, t]);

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
    if (!student) { setBad('student'); showToast('error', t('tuition.pickStudent'), t('common.fixField')); return; }
    if (!Number.isFinite(amount) || amount < 0 || amount >= standard) {
      setBad('reduced');
      showToast('error', t('tuition.badAmount'), t('common.fixField'));
      return;
    }
    if (reasonProblem) { setBad('reason'); showToast('error', reasonProblem); return; }
    if (!accountId) { setBad('account'); showToast('error', t('tuition.pickAccount'), t('common.fixField')); return; }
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
      showToast('success', t('tuition.sent'));
      setReduced('');
      await load();
    } catch (error) {
      showToast('error', t('tuition.title'), userErrorMessage(error));
    }
  };

  const review = async (request: TuitionReductionRequest, action: 'approved' | 'rejected') => {
    try {
      await reviewTuitionReduction({ request, action, reviewedBy: getCurrentActorLabel('Principal') });
      showToast('success', action === 'approved' ? t('tuition.approvedBill') : t('tuition.rejected'));
      await load();
    } catch (error) {
      showToast('error', t('action.approve'), userErrorMessage(error));
    }
  };

  const discountAccounts = accounts.length ? accounts : [{ id: FEE_DISCOUNT_ACCOUNT_ID, name: 'ছাড়', type: 'nominal' as const, openingBalance: 0, createdAt: '' }];
  const rows = [
    ...requests.map((request) => ({
      id: request.id,
      title: request.studentName,
      detail: `৳ ${n(request.standardAmount)} → ৳ ${n(request.reducedAmount)} · ${request.reason}`,
      status: request.status,
      request,
    })),
    ...admissions.map((admission) => ({
      id: admission.id,
      title: `${admission.studentName} (${t('tuition.admissionTag')})`,
      detail: `৳ ${n(admission.tuitionReduction?.standardAmount || 0)} → ৳ ${n(admission.tuitionReduction?.reducedAmount || 0)} · ${admission.tuitionReduction?.reason || ''}`,
      status: admission.status === 'approved' ? 'approved' : admission.status === 'rejected' ? 'rejected' : 'pending',
      request: null as TuitionReductionRequest | null,
    })),
  ];

  return (
    <div className="space-y-6" style={bnFont}>
      <div>
        <p className={kicker}>Running Student Tuition Reduction</p>
        <h3 className={panelTitle}>{t('tuition.title')}</h3>
        <p className="text-xs text-school-muted font-medium mt-1 max-w-3xl">{t('tuition.subtitle')}</p>
      </div>
      <form onSubmit={submit} className={`${panelCard} grid md:grid-cols-2 gap-4`}>
        <label className={fieldLabel}>{t('field.student')}
          <select id="field-student" value={studentId} onChange={(event) => setStudentId(event.target.value)} className={`${fieldInput} ${bad === 'student' ? fieldBad : ''}`}>
            <option value="">{t('action.choose')}</option>
            {students.map((student) => <option key={student.studentId} value={student.studentId}>{student.name} — {student.studentId}</option>)}
          </select>
        </label>
        <label className={fieldLabel}>{t('field.standardTuition', { amount: n(standard) })}
          <input id="field-reduced" value={reduced} onChange={(event) => setReduced(event.target.value)} placeholder={t('tuition.placeholder')} className={`${fieldInput} ${bad === 'reduced' ? fieldBad : ''}`} />
        </label>
        <label className={fieldLabel}>{t('field.reason')}
          <select id="field-reason" value={reasonCode} onChange={(event) => setReasonCode(event.target.value)} className={`${fieldInput} ${bad === 'reason' ? fieldBad : ''}`}>
            <option value="">{t('action.choose')}</option>
            {DISCOUNT_REASONS.map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}
          </select>
        </label>
        <label className={fieldLabel}>{t('field.account')}
          <select id="field-account" value={accountId} onChange={(event) => setAccountId(event.target.value)} className={`${fieldInput} ${bad === 'account' ? fieldBad : ''}`}>
            {discountAccounts.map((account) => <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>)}
          </select>
        </label>
        {reasonCode === 'other' && (
          <label className={`${fieldLabel} md:col-span-2`}>{t('field.otherReason')}
            <input value={reasonNote} onChange={(event) => setReasonNote(event.target.value)} className={fieldInput} />
          </label>
        )}
        <div className="md:col-span-2 flex justify-end">
          <button type="submit" className={goldButton}><Send size={14} /> {t('action.submitForApproval')}</button>
        </div>
      </form>
      <section className={`${panelCard} space-y-3`}>
        <h4 className={kicker}>{t('tuition.listTitle')}</h4>
        {rows.length === 0 && <p className="text-sm text-school-muted text-center py-8">{t('empty.none')}</p>}
        {rows.map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 border border-school-border rounded-2xl p-4">
            <div>
              <p className="font-black text-school-blue text-sm">{row.title}</p>
              <p className="text-xs text-school-muted mt-1">{row.detail}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-school-blue">{t(STATUS_KEY[row.status] ?? 'status.pending')}</span>
              {owner && row.request?.status === 'pending' && (
                <>
                  <button type="button" onClick={() => review(row.request!, 'approved')} className={goldButton}>{t('action.approve')}</button>
                  <button type="button" onClick={() => review(row.request!, 'rejected')} className={`${ghostButton} text-red-700`}>{t('action.reject')}</button>
                </>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
