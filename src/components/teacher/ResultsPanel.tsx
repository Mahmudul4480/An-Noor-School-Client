import React from 'react';
import { Send } from 'lucide-react';
import { fetchExams, fetchMarksForExam, finalizeExam, saveExamMarks, type SchoolExam } from '../../lib/exams';
import { subjectsTeacherMayEnter } from '../../lib/examAccess';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { getCurrentActorLabel } from '../../lib/actor';
import { useT } from '../../i18n';
import type { DutyAssignment } from '../../types';
import { focusFieldEl, sortByRoll, type TeacherClassRow } from './types';
import { fieldBad, fieldInput, goldButton, ghostButton, kicker, panelCard, panelTitle } from '../accounts/panelChrome';

export function ResultsPanel({ rows, teacherName, duties }: { rows: TeacherClassRow[]; teacherName: string; duties: DutyAssignment[] }) {
  const { t, n } = useT();
  const [exams, setExams] = React.useState<SchoolExam[]>([]);
  const [examId, setExamId] = React.useState('');
  const [subject, setSubject] = React.useState('');
  const [bad, setBad] = React.useState('');
  const [scores, setScores] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const exam = exams.find((item) => item.id === examId) ?? exams[0];
  const row = rows.find((item) => item.className === exam?.className && (item.section === '' || item.section === exam?.section || exam?.section === ''));
  const students = React.useMemo(() => sortByRoll(row?.students ?? []), [row]);
  const access = exam ? subjectsTeacherMayEnter({
    duties,
    className: exam.className,
    section: exam.section,
    catalog: exam.subjects.map((item) => item.name),
  }) : { subjects: [], canFinalize: false, canEnter: false };

  React.useEffect(() => {
    fetchExams()
      .then((list) => {
        const keys = new Set(rows.map((item) => item.key));
        const mine = list.filter((item) => keys.has(item.key) || rows.some((rowItem) => rowItem.className === item.className));
        setExams(mine);
        setExamId((prev) => prev || mine[0]?.id || '');
      })
      .catch((error) => showToast('error', t('results.title'), userErrorMessage(error)));
  }, [rows, t]);

  const subjectKey = access.subjects.join('|');
  React.useEffect(() => {
    if (!exam) return;
    const allowed = subjectKey ? subjectKey.split('|') : [];
    setSubject((prev) => (allowed.includes(prev) ? prev : allowed[0] || ''));
    const first = allowed[0] || '';
    fetchMarksForExam(exam).then((marks) => {
      const next: Record<string, string> = {};
      marks.filter((mark) => mark.subject === first).forEach((mark) => { next[mark.studentId] = String(mark.score); });
      if (first) setScores(next);
    }).catch(() => undefined);
  }, [exam, subjectKey]);

  const save = async () => {
    if (!exam) {
      setBad('exam');
      focusFieldEl('result-exam');
      showToast('error', t('results.pickExam'), t('common.fixField'));
      return;
    }
    if (!subject || !access.subjects.includes(subject)) {
      setBad('subject');
      focusFieldEl('result-subject');
      showToast('error', t('results.notYourSubject'), t('common.fixField'));
      return;
    }
    setBusy(true);
    try {
      await saveExamMarks({
        exam,
        teacherName,
        rows: students.map((student) => ({
          studentId: student.studentId,
          studentName: student.name || '',
          subject,
          score: Number(scores[student.studentId] || 0),
        })),
      });
      showToast('success', t('results.saved'), `${exam.name} · ${subject}`);
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      showToast('error', t('results.title'), code === 'exam-published' ? t('results.published') : userErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const finalize = async () => {
    if (!exam) return;
    setBusy(true);
    try {
      await finalizeExam(exam, getCurrentActorLabel(teacherName || 'Teacher'), students.map((student) => ({ studentId: student.studentId, name: student.name || '' })));
      showToast('success', t('results.finalized'));
      setExams(await fetchExams());
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      showToast('error', t('results.title'), code === 'exam-incomplete' ? t('results.incomplete') : userErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={panelCard}>
      <p className={kicker}>{t('results.enterMarks')}</p>
      <h3 className={panelTitle}>{t('menu.results')}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 my-4">
        <select id="result-exam" className={`${fieldInput} ${bad === 'exam' ? fieldBad : ''}`} value={exam?.id ?? ''} onChange={(event) => { setExamId(event.target.value); setBad(''); }}>
          {exams.length === 0 && <option value="">{t('empty.noExams')}</option>}
          {exams.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.className}{item.section ? ` · ${item.section}` : ''} · {item.academicYear}</option>)}
        </select>
        <select id="result-subject" className={`${fieldInput} ${bad === 'subject' ? fieldBad : ''}`} value={subject} onChange={(event) => { setSubject(event.target.value); setBad(''); }}>
          {access.subjects.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
      {!access.canEnter && exam && <p className="text-sm text-school-muted mb-3">{t('results.notYourSubject')}</p>}
      <div className="space-y-2">
        {students.map((student) => (
          <label key={student.studentId} className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl">
            <span className="text-sm font-bold text-school-blue">{student.roll ? `${student.roll}. ` : ''}{student.name}</span>
            <input inputMode="numeric" className={`${fieldInput} w-28 mt-0`} value={scores[student.studentId] ?? ''} placeholder={n(0)} onChange={(event) => setScores((prev) => ({ ...prev, [student.studentId]: event.target.value }))} />
          </label>
        ))}
        {students.length === 0 && <p className="text-sm text-school-muted text-center py-6">{t('empty.noStudents')}</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={busy || !access.canEnter} onClick={() => { void save(); }} className={goldButton}><Send size={14} /> {busy ? t('action.working') : t('action.save')}</button>
        {access.canFinalize && exam && exam.status !== 'published' && exam.status !== 'finalized' && (
          <button type="button" disabled={busy} onClick={() => { void finalize(); }} className={ghostButton}>{t('action.finalize')}</button>
        )}
      </div>
    </div>
  );
}
