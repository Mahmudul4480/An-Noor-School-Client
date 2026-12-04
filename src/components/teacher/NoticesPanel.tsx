import React from 'react';
import { fetchNoticesForKey, noticeTime, saveGuardianNotice, type GuardianNotice } from '../../lib/classWork';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { scopeKey } from '../../lib/teacherTasks';
import { card, focusFieldEl, h, input, inputErr, type TeacherClassRow } from './types';

export function NoticesPanel({ rows, teacherName }: { rows: TeacherClassRow[]; teacherName: string }) {
  const [rowKey, setRowKey] = React.useState(rows[0]?.key ?? '');
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [bad, setBad] = React.useState('');
  const [items, setItems] = React.useState<GuardianNotice[]>([]);
  const [busy, setBusy] = React.useState(false);
  const row = rows.find((item) => item.key === rowKey);

  const load = React.useCallback(async () => {
    if (!row) return;
    setItems(await fetchNoticesForKey(scopeKey(row.className, row.section)));
  }, [row]);

  React.useEffect(() => {
    load().catch((err) => showToast('error', 'নোটিশ লোড হয়নি', userErrorMessage(err)));
  }, [load]);

  const save = async () => {
    if (!row) {
      setBad('class');
      focusFieldEl('notice-class');
      showToast('error', 'ক্লাস বেছে নিন', 'লাল দাগ দেওয়া ঘরটি ঠিক করুন।');
      return;
    }
    if (!title.trim()) {
      setBad('title');
      focusFieldEl('notice-title');
      showToast('error', 'শিরোনাম লিখুন', 'লাল দাগ দেওয়া ঘরটি ঠিক করুন।');
      return;
    }
    if (!body.trim()) {
      setBad('body');
      focusFieldEl('notice-body');
      showToast('error', 'বিবরণ লিখুন', 'লাল দাগ দেওয়া ঘরটি ঠিক করুন।');
      return;
    }
    setBusy(true);
    try {
      await saveGuardianNotice({
        className: row.className,
        section: row.section,
        key: scopeKey(row.className, row.section),
        title,
        body,
        studentIds: row.students.map((student) => student.studentId),
        teacherName,
      });
      showToast('success', 'নোটিশ পাঠানো হয়েছে', row.label);
      setTitle('');
      setBody('');
      await load();
    } catch (err) {
      showToast('error', 'নোটিশ যায়নি', userErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${card} space-y-4`}>
      <h3 className={h}>অভিভাবক নোটিশ</h3>
      <select id="notice-class" className={`${input} ${bad === 'class' ? inputErr : ''}`} value={rowKey} onChange={(event) => { setRowKey(event.target.value); setBad(''); }}>
        {rows.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
      </select>
      <input id="notice-title" className={`${input} ${bad === 'title' ? inputErr : ''}`} value={title} placeholder="শিরোনাম" onChange={(event) => { setTitle(event.target.value); setBad(''); }} />
      <textarea id="notice-body" className={`${input} min-h-24 ${bad === 'body' ? inputErr : ''}`} value={body} placeholder="বিবরণ" onChange={(event) => { setBody(event.target.value); setBad(''); }} />
      <button type="button" disabled={busy} onClick={() => { void save(); }} className="px-5 py-3 rounded-2xl bg-school-gold text-school-blue text-xs font-black disabled:opacity-60">পাঠান</button>
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="p-3 bg-slate-50 rounded-xl">
            <p className="text-sm font-black text-school-blue">{item.title}</p>
            <p className="text-[11px] text-school-muted">{noticeTime(item.createdAtIso)}</p>
            <p className="text-sm mt-1">{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
