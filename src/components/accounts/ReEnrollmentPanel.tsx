import React from 'react';
import { Send } from 'lucide-react';
import { CLASS_OPTIONS } from '../../lib/schoolConstants';
import { SHIFT_OPTIONS, shiftLabel, type StudentShift } from '../../lib/shifts';
import { defaultReEnrollAction, nextAcademicYear } from '../../lib/academicProgress';
import { applyReEnrollment, enrollmentBlocksChoice, fetchEnrollmentHistory, settleReadyReEnrollments, studentsForReEnrollment, type ReEnrollAction, type StudentEnrollmentRecord } from '../../lib/reEnrollment';
import { fetchStudents } from '../../lib/students';
import { fetchInvoices } from '../../lib/invoices';
import { outstandingDue } from '../../lib/feeDue';
import { formatLocaleNumber } from '../../i18n/lang';
import { fetchSchoolSettings } from '../../lib/schoolSettings';
import { getCurrentActorLabel } from '../../lib/actor';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { useT } from '../../i18n';
import type { DictKey } from '../../i18n/en';
import type { Student, StudentInvoice } from '../../types';
import { TransferCertificatePanel } from './TransferCertificatePanel';
import { bnFont, fieldInput, fieldLabel, goldButton, kicker, panelCard, panelTitle, tableHead } from './panelChrome';

interface RowState {
  action: ReEnrollAction;
  nextClass: string;
  nextShift: StudentShift;
  reason: string;
}

const STATUS_KEY: Record<string, DictKey> = {
  awaiting_fee: 'status.awaitingFee',
  promoted: 'status.promoted',
  leaving: 'status.leaving',
};

export function ReEnrollmentPanel() {
  const { t } = useT();
  const [students, setStudents] = React.useState<Student[]>([]);
  const [invoices, setInvoices] = React.useState<StudentInvoice[]>([]);
  const [history, setHistory] = React.useState<StudentEnrollmentRecord[]>([]);
  const [className, setClassName] = React.useState('all');
  const [year, setYear] = React.useState('');
  const [fee, setFee] = React.useState('0');
  const [rows, setRows] = React.useState<Record<string, RowState>>({});
  const [bad, setBad] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    await settleReadyReEnrollments().catch(() => undefined);
    const [people, settings, past, bills] = await Promise.all([fetchStudents(), fetchSchoolSettings(), fetchEnrollmentHistory(), fetchInvoices()]);
    setStudents(people);
    setInvoices(bills);
    setHistory(past);
    setYear((prev) => prev || nextAcademicYear(settings.academicYear || String(new Date().getFullYear())));
  }, []);

  React.useEffect(() => { load().catch((error) => showToast('error', t('reenroll.title'), userErrorMessage(error))); }, [load, t]);

  const visible = studentsForReEnrollment(students, className, year);
  const stateFor = (student: Student): RowState => {
    const preset = defaultReEnrollAction(student.class);
    return rows[student.studentId] ?? {
      action: preset.action,
      nextClass: preset.nextClass,
      nextShift: student.shift === 'morning' ? 'morning' : 'day',
      reason: '',
    };
  };

  const apply = async () => {
    if (!year.trim()) { setBad('year'); showToast('error', t('reenroll.needYear'), t('common.fixField')); return; }
    setBad('');
    setBusy(true);
    try {
      const result = await applyReEnrollment({
        academicYear: year.trim(),
        feeAmount: Number(fee) || 0,
        actor: getCurrentActorLabel('Accounts'),
        choices: visible
          .filter((student) => !enrollmentBlocksChoice(history, student.studentId, year.trim()))
          .map((student) => {
            const row = stateFor(student);
            return { studentId: student.studentId, action: row.action, nextClass: row.nextClass, nextShift: row.nextShift, reason: row.reason };
          }),
      });
      showToast('success', t('reenroll.title'), t('reenroll.done', { moved: result.moved, waiting: result.waiting, left: result.left }));
      await load();
    } catch (error) {
      showToast('error', t('reenroll.title'), userErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6" style={bnFont}>
      <div>
        <p className={kicker}>Re-enrollment</p>
        <h3 className={panelTitle}>{t('reenroll.title')}</h3>
        <p className="text-xs text-school-muted font-medium mt-1 max-w-3xl">{t('reenroll.subtitle')}</p>
      </div>
      <div className={`${panelCard} grid md:grid-cols-4 gap-4`}>
        <label className={fieldLabel}>{t('field.class')}
          <select value={className} onChange={(event) => setClassName(event.target.value)} className={fieldInput}>
            <option value="all">{t('action.allClasses')}</option>
            {CLASS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className={fieldLabel}>{t('field.year')}
          <input id="field-year" value={year} onChange={(event) => setYear(event.target.value)} className={`${fieldInput} ${bad === 'year' ? 'border-red-500 bg-red-50' : ''}`} />
        </label>
        <label className={fieldLabel}>{t('field.fee')}
          <input value={fee} onChange={(event) => setFee(event.target.value)} className={fieldInput} />
        </label>
        <div className="flex items-end">
          <button type="button" disabled={busy} onClick={apply} className={`${goldButton} w-full`}>
            <Send size={14} /> {busy ? t('action.working') : t('action.submitForApproval')}
          </button>
        </div>
      </div>
      <div className={`${panelCard} overflow-x-auto !p-0`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-school-border">
              <th className={tableHead}>{t('field.student')}</th>
              <th className={tableHead}>{t('field.now')}</th>
              <th className={tableHead}>{t('field.decision')}</th>
              <th className={tableHead}>{t('field.nextClass')}</th>
              <th className={tableHead}>{t('field.shift')}</th>
              <th className={tableHead}>{t('field.status')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-sm text-school-muted">{t('empty.noStudents')}</td></tr>
            )}
            {visible.map((student) => {
              const row = stateFor(student);
              const queued = enrollmentBlocksChoice(history, student.studentId, year.trim());
              const set = (patch: Partial<RowState>) => setRows((prev) => ({ ...prev, [student.studentId]: { ...row, ...patch } }));
              return (
                <tr key={student.studentId} className="border-t border-slate-100">
                  <td className="p-3 font-bold text-school-blue">{student.name}<div className="text-[11px] text-school-muted font-medium">{student.studentId}</div>
                    {outstandingDue(invoices, student.studentId) > 0 && (
                      <div className="mt-1 text-[11px] font-black text-red-600">{t('reenroll.dueWarning', { amount: formatLocaleNumber(outstandingDue(invoices, student.studentId)) })}</div>
                    )}
                  </td>
                  <td className="p-3">{student.class} · {shiftLabel(student.shift) || student.section || '—'}</td>
                  <td className="p-3">
                    <select disabled={!!queued} value={row.action} onChange={(event) => set({ action: event.target.value as ReEnrollAction })} className={fieldInput}>
                      <option value="promote">{t('reenroll.promote')}</option>
                      <option value="repeat">{t('reenroll.repeat')}</option>
                      <option value="leave">{t('reenroll.leave')}</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <select disabled={!!queued || row.action !== 'promote'} value={row.nextClass} onChange={(event) => set({ nextClass: event.target.value })} className={fieldInput}>
                      {CLASS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </td>
                  <td className="p-3">
                    <select disabled={!!queued || row.action === 'leave'} value={row.nextShift} onChange={(event) => set({ nextShift: event.target.value as StudentShift })} className={fieldInput}>
                      {SHIFT_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-[10px] font-black uppercase tracking-widest text-school-blue">
                    {queued ? t(STATUS_KEY[queued.status] ?? 'status.pending') : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <TransferCertificatePanel />
    </div>
  );
}
