import React from 'react';
import { fetchResultsForKey, saveClassResults } from '../../lib/classWork';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { scopeKey } from '../../lib/teacherTasks';
import { card, focusFieldEl, h, input, inputErr, sortByRoll, type TeacherClassRow } from './types';

export function ResultsPanel({ rows, teacherName }: { rows: TeacherClassRow[]; teacherName: string }) {
  const [rowKey, setRowKey] = React.useState(rows[0]?.key ?? '');
  const [subject, setSubject] = React.useState('');
  const [bad, setBad] = React.useState('');
  const [scores, setScores] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const row = rows.find((item) => item.key === rowKey);
  const students = React.useMemo(() => sortByRoll(row?.students ?? []), [row]);

  React.useEffect(() => {
    if (!row) return;
    fetchResultsForKey(scopeKey(row.className, row.section)).catch((err) => {
      showToast('error', 'ফলাফল লোড হয়নি', userErrorMessage(err));
    });
  }, [row]);

  const save = async () => {
    if (!row) {
      setBad('class');
      focusFieldEl('result-class');
      showToast('error', 'ক্লাস বেছে নিন', 'লাল দাগ দেওয়া ঘরটি ঠিক করুন।');
      return;
    }
    if (!subject.trim()) {
      setBad('subject');
      focusFieldEl('result-subject');
      showToast('error', 'বিষয় লিখুন', 'লাল দাগ দেওয়া ঘরটি ঠিক করুন।');
      return;
    }
    setBusy(true);
    try {
      await saveClassResults({
        className: row.className,
        section: row.section,
        key: scopeKey(row.className, row.section),
        subject,
        term: 'চলতি',
        teacherName,
        rows: students.map((student) => {
          const score = Number(scores[student.studentId] || 0);
          return { student, score: Number.isFinite(score) ? score : 0, maxScore: 100 };
        }),
      });
      showToast('success', 'ফলাফল জমা হয়েছে', `${row.label} · ${subject}`);
      setSubject('');
      setScores({});
    } catch (err) {
      showToast('error', 'ফলাফল জমা হয়নি', userErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={card}>
      <h3 className={h}>ফলাফল এন্ট্রি</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <select id="result-class" className={`${input} ${bad === 'class' ? inputErr : ''}`} value={rowKey} onChange={(event) => { setRowKey(event.target.value); setBad(''); }}>
          {rows.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
        </select>
        <input id="result-subject" className={`${input} ${bad === 'subject' ? inputErr : ''}`} value={subject} placeholder="বিষয়" onChange={(event) => { setSubject(event.target.value); setBad(''); }} />
      </div>
      <div className="space-y-2">
        {students.map((student) => (
          <label key={student.studentId} className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl">
            <span className="text-sm font-bold text-school-blue">{student.roll ? `${student.roll}. ` : ''}{student.name}</span>
            <input inputMode="numeric" className={`${input} w-24`} value={scores[student.studentId] ?? ''} placeholder="নম্বর" onChange={(event) => setScores((prev) => ({ ...prev, [student.studentId]: event.target.value }))} />
          </label>
        ))}
      </div>
      <button type="button" disabled={busy} onClick={() => { void save(); }} className="mt-4 px-5 py-3 rounded-2xl bg-school-gold text-school-blue text-xs font-black disabled:opacity-60">জমা দিন</button>
    </div>
  );
}
