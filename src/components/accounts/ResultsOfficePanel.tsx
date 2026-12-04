import React from 'react';
import { Printer, Send, Stamp } from 'lucide-react';
import { CLASS_OPTIONS, sectionsForClass } from '../../lib/schoolConstants';
import { SUBJECT_SUGGESTIONS, fetchTopicsForKeys } from '../../lib/teaching';
import { scopeKey } from '../../lib/teacherTasks';
import { fetchExams, fetchCardsForExam, finalizeExam, publishExam, saveExam, type ExamSubject, type SchoolExam } from '../../lib/exams';
import { buildResultCardsHtml, type ResultCardPrint } from '../../lib/resultPrint';
import { downloadHtmlPdf } from '../../lib/printHtml';
import { fetchSchoolSettings } from '../../lib/schoolSettings';
import { isOwnerLevel, readStoredRole } from '../../lib/roles';
import { getCurrentActorLabel } from '../../lib/actor';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { useT } from '../../i18n';
import type { DictKey } from '../../i18n/en';
import { bnFont, fieldBad, fieldInput, fieldLabel, goldButton, ghostButton, kicker, panelCard, panelTitle, tableHead } from './panelChrome';
import { TransferCertificatePanel } from './TransferCertificatePanel';

const EXAM_ERROR: Record<string, DictKey> = {
  'exam-name': 'results.pickExam',
  'exam-class': 'results.pickClass',
  'exam-subjects': 'results.needSubjects',
  'exam-incomplete': 'results.incomplete',
  'exam-finalize-first': 'results.finalizeFirst',
  'exam-published': 'results.published',
};

function messageFor(error: unknown, t: (key: DictKey) => string): string {
  const code = error instanceof Error ? error.message : '';
  return EXAM_ERROR[code] ? t(EXAM_ERROR[code]) : userErrorMessage(error);
}

export function ResultsOfficePanel() {
  const { t, n, lang } = useT();
  const owner = isOwnerLevel(readStoredRole());
  const [exams, setExams] = React.useState<SchoolExam[]>([]);
  const [className, setClassName] = React.useState<string>(CLASS_OPTIONS[0]);
  const [section, setSection] = React.useState('');
  const [year, setYear] = React.useState('');
  const [examName, setExamName] = React.useState('Half Yearly');
  const [subjects, setSubjects] = React.useState<ExamSubject[]>(SUBJECT_SUGGESTIONS.slice(0, 4).map((name) => ({ name, fullMarks: 100, passMarks: 33 })));
  const [bad, setBad] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const sections = sectionsForClass(className);

  const load = React.useCallback(async () => {
    const [rows, settings] = await Promise.all([fetchExams(), fetchSchoolSettings()]);
    setExams(rows);
    setYear((prev) => prev || settings.academicYear);
  }, []);

  React.useEffect(() => { load().catch((error) => showToast('error', t('results.title'), userErrorMessage(error))); }, [load, t]);

  const loadCurriculum = async () => {
    try {
      const topics = await fetchTopicsForKeys([scopeKey(className, section)]);
      const names = [...new Set(topics.map((topic) => topic.subject).filter(Boolean))];
      if (!names.length) { showToast('error', t('results.title'), t('empty.notTracked')); return; }
      setSubjects(names.map((name) => ({ name, fullMarks: 100, passMarks: 33 })));
    } catch (error) {
      showToast('error', t('results.title'), userErrorMessage(error));
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!examName.trim()) { setBad('name'); showToast('error', t('results.pickExam'), t('common.fixField')); return; }
    if (!subjects.some((subject) => subject.name.trim() && subject.fullMarks > 0)) {
      setBad('subjects');
      showToast('error', t('results.needSubjects'), t('common.fixField'));
      return;
    }
    setBad('');
    setBusy(true);
    try {
      await saveExam({
        name: examName,
        academicYear: year,
        className,
        section,
        subjects,
        actor: getCurrentActorLabel('Principal'),
      });
      showToast('success', t('results.saved'));
      await load();
    } catch (error) {
      showToast('error', t('results.title'), messageFor(error, t));
    } finally {
      setBusy(false);
    }
  };

  const cardLabels = (): ResultCardPrint['labels'] => ({
    title: t('results.guardianTitle'),
    student: t('field.student'),
    class: t('field.class'),
    roll: t('field.roll'),
    session: t('field.session'),
    subject: t('field.subject'),
    marks: t('field.amount'),
    full: t('field.fullMarks'),
    pass: t('field.passMarks'),
    grade: t('field.grade'),
    point: 'GP',
    total: t('field.total'),
    gpa: t('field.gpa'),
    position: t('results.positionLine'),
    attendance: t('field.attendance'),
    classTeacher: t('results.classTeacherSign'),
    principal: t('results.principalSign'),
  });

  const printExam = async (exam: SchoolExam) => {
    const cards = await fetchCardsForExam(exam.id);
    if (!cards.length) { showToast('error', t('results.title'), t('empty.noResults')); return; }
    const html = buildResultCardsHtml(cards.map((card) => ({
      examName: card.examName,
      academicYear: card.academicYear,
      studentName: card.studentName,
      studentId: card.studentId,
      className: card.className,
      section: card.section,
      roll: card.roll,
      subjects: card.subjects,
      total: card.total,
      fullTotal: card.fullTotal,
      gpa: card.gpa,
      grade: card.grade,
      position: card.position,
      attendanceText: card.attendanceTracked ? t('results.attendanceLine', { present: n(card.attendancePresent), total: n(card.attendanceTotal) }) : t('common.notTracked'),
      labels: cardLabels(),
    })), lang);
    await downloadHtmlPdf(`${exam.name}-${exam.className}.pdf`, html);
  };

  const run = async (exam: SchoolExam, kind: 'finalize' | 'publish') => {
    setBusy(true);
    try {
      if (kind === 'finalize') await finalizeExam(exam, getCurrentActorLabel('Principal'));
      else await publishExam(exam, getCurrentActorLabel('Principal'));
      showToast('success', kind === 'finalize' ? t('results.finalized') : t('results.published'));
      await load();
    } catch (error) {
      showToast('error', t('results.title'), messageFor(error, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6" style={bnFont}>
      <div>
        <p className={kicker}>Result Card</p>
        <h3 className={panelTitle}>{t('results.title')}</h3>
        <p className="text-xs text-school-muted font-medium mt-1 max-w-3xl">{t('results.subtitle')}</p>
      </div>
      <form onSubmit={submit} className={`${panelCard} space-y-4`}>
        <div className="grid md:grid-cols-4 gap-4">
          <label className={fieldLabel}>{t('field.class')}
            <select value={className} onChange={(event) => { setClassName(event.target.value); setSection(''); }} className={fieldInput}>
              {CLASS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className={fieldLabel}>{t('field.section')}
            <select value={section} onChange={(event) => setSection(event.target.value)} className={fieldInput}>
              <option value="">{t('action.allClasses')}</option>
              {sections.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className={fieldLabel}>{t('field.year')}
            <input value={year} onChange={(event) => setYear(event.target.value)} className={fieldInput} />
          </label>
          <label className={fieldLabel}>{t('field.examName')}
            <input id="field-exam" list="exam-names" value={examName} onChange={(event) => setExamName(event.target.value)} className={`${fieldInput} ${bad === 'name' ? fieldBad : ''}`} />
            <datalist id="exam-names">
              <option value="Half Yearly" />
              <option value="Annual" />
              <option value={t('results.halfYearly')} />
              <option value={t('results.annual')} />
            </datalist>
          </label>
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className={kicker}>{t('field.subject')}</p>
          <button type="button" onClick={() => { void loadCurriculum(); }} className={ghostButton}>{t('action.loadSubjects')}</button>
        </div>
        <div className={`space-y-2 ${bad === 'subjects' ? 'rounded-2xl ring-2 ring-red-200 p-2' : ''}`}>
          {subjects.map((subject, index) => (
            <div key={`${subject.name}-${index}`} className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input value={subject.name} onChange={(event) => setSubjects((prev) => prev.map((row, i) => i === index ? { ...row, name: event.target.value } : row))} className={fieldInput} placeholder={t('field.subject')} />
              <input inputMode="numeric" value={subject.fullMarks} onChange={(event) => setSubjects((prev) => prev.map((row, i) => i === index ? { ...row, fullMarks: Number(event.target.value) } : row))} className={fieldInput} placeholder={t('field.fullMarks')} />
              <input inputMode="numeric" value={subject.passMarks} onChange={(event) => setSubjects((prev) => prev.map((row, i) => i === index ? { ...row, passMarks: Number(event.target.value) } : row))} className={fieldInput} placeholder={t('field.passMarks')} />
              <button type="button" onClick={() => setSubjects((prev) => prev.filter((_, i) => i !== index))} className={ghostButton}>{t('action.remove')}</button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" onClick={() => setSubjects((prev) => [...prev, { name: '', fullMarks: 100, passMarks: 33 }])} className={ghostButton}>{t('action.addSubject')}</button>
          <button type="submit" disabled={busy} className={goldButton}><Send size={14} /> {busy ? t('action.working') : t('action.submitForApproval')}</button>
        </div>
      </form>
      <section className={`${panelCard} overflow-x-auto !p-0`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-school-border">
              <th className={tableHead}>{t('field.examName')}</th>
              <th className={tableHead}>{t('field.class')}</th>
              <th className={tableHead}>{t('field.session')}</th>
              <th className={tableHead}>{t('field.status')}</th>
              <th className={tableHead}>{t('field.action')}</th>
            </tr>
          </thead>
          <tbody>
            {exams.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-school-muted">{t('empty.noExams')}</td></tr>}
            {exams.map((exam) => (
              <tr key={exam.id} className="border-t border-slate-100">
                <td className="p-3 font-black text-school-blue">{exam.name}</td>
                <td className="p-3">{exam.className}{exam.section ? ` · ${exam.section}` : ''}</td>
                <td className="p-3">{exam.academicYear}</td>
                <td className="p-3 text-[10px] font-black uppercase tracking-widest">{exam.status}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {owner && exam.status !== 'published' && exam.status !== 'finalized' && (
                      <button type="button" disabled={busy} onClick={() => { void run(exam, 'finalize'); }} className={ghostButton}>{t('action.finalize')}</button>
                    )}
                    {owner && exam.status === 'finalized' && (
                      <button type="button" disabled={busy} onClick={() => { void run(exam, 'publish'); }} className={goldButton}><Stamp size={14} /> {t('action.publish')}</button>
                    )}
                    {exam.status === 'published' && (
                      <button type="button" onClick={() => { void printExam(exam); }} className={goldButton}><Printer size={14} /> {t('action.bulkPrint')}</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <TransferCertificatePanel />
    </div>
  );
}
