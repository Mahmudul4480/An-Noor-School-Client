import React from 'react';
import { CLASS_OPTIONS } from '../../lib/schoolConstants';
import { SHIFT_OPTIONS, shiftLabel, type StudentShift } from '../../lib/shifts';
import { applyReEnrollment, studentsForReEnrollment, type ReEnrollAction } from '../../lib/reEnrollment';
import { fetchStudents } from '../../lib/students';
import { fetchSchoolSettings } from '../../lib/schoolSettings';
import { getCurrentActorLabel } from '../../lib/actor';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import type { Student } from '../../types';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };

interface RowState {
  action: ReEnrollAction;
  nextClass: string;
  nextShift: StudentShift;
}

export function ReEnrollmentPanel() {
  const [students, setStudents] = React.useState<Student[]>([]);
  const [className, setClassName] = React.useState('all');
  const [year, setYear] = React.useState('');
  const [fee, setFee] = React.useState('0');
  const [rows, setRows] = React.useState<Record<string, RowState>>({});
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    Promise.all([fetchStudents(), fetchSchoolSettings()])
      .then(([people, settings]) => {
        setStudents(people);
        setYear(settings.academicYear || String(new Date().getFullYear()));
      })
      .catch((error) => showToast('error', 'পুনঃভর্তি', userErrorMessage(error)));
  }, []);

  const visible = studentsForReEnrollment(students, className);
  const stateFor = (student: Student): RowState => rows[student.studentId] ?? {
    action: 'promote',
    nextClass: student.class,
    nextShift: student.shift === 'morning' ? 'morning' : 'day',
  };

  const apply = async () => {
    if (!year.trim()) { showToast('error', 'শিক্ষাবর্ষ লিখুন'); return; }
    setBusy(true);
    try {
      const result = await applyReEnrollment({
        academicYear: year.trim(),
        feeAmount: Number(fee) || 0,
        actor: getCurrentActorLabel('Accounts'),
        choices: visible.map((student) => {
          const row = stateFor(student);
          return { studentId: student.studentId, action: row.action, nextClass: row.nextClass, nextShift: row.nextShift };
        }),
      });
      showToast('success', 'পুনঃভর্তি হয়েছে', `${result.moved} জন উত্তীর্ণ/পুনরায়, ${result.left} জন ছাড়লেন, বিল ${result.invoices}`);
      setStudents(await fetchStudents());
    } catch (error) {
      showToast('error', 'পুনঃভর্তি', userErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" style={bn}>
      <div>
        <h3 className="text-lg font-black text-school-blue">পুনঃভর্তি</h3>
        <p className="text-xs text-school-muted">পুরনো বছরের তথ্য থেকে যায়। নতুন বছরের ক্লাস ও শিফট লাইভ রেকর্ডে বসে, তাই অভিভাবক ও শিক্ষক নতুন ক্লাস দেখেন। ফি থাকলে বিল তৈরি হয় এবং আদায়ের অনুমোদন আগের নিয়মে হয়।</p>
      </div>
      <div className="grid md:grid-cols-4 gap-3 bg-white border rounded-3xl p-4">
        <label className="text-xs font-bold">ক্লাস
          <select value={className} onChange={(event) => setClassName(event.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2">
            <option value="all">সব ক্লাস</option>
            {CLASS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">নতুন শিক্ষাবর্ষ
          <input value={year} onChange={(event) => setYear(event.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2" />
        </label>
        <label className="text-xs font-bold">পুনঃভর্তি ফি (৳)
          <input value={fee} onChange={(event) => setFee(event.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2" />
        </label>
        <button type="button" disabled={busy} onClick={apply} className="self-end py-2 rounded-xl bg-school-blue text-white font-black disabled:opacity-60">{busy ? 'হচ্ছে…' : 'প্রয়োগ'}</button>
      </div>
      <div className="bg-white border rounded-3xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-school-muted">
              <th className="p-3">শিক্ষার্থী</th>
              <th className="p-3">এখন</th>
              <th className="p-3">সিদ্ধান্ত</th>
              <th className="p-3">পরের ক্লাস</th>
              <th className="p-3">শিফট</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((student) => {
              const row = stateFor(student);
              const set = (patch: Partial<RowState>) => setRows((prev) => ({ ...prev, [student.studentId]: { ...row, ...patch } }));
              return (
                <tr key={student.studentId} className="border-t">
                  <td className="p-3 font-bold">{student.name}<div className="text-[11px] text-school-muted">{student.studentId}</div></td>
                  <td className="p-3">{student.class} · {shiftLabel(student.shift) || student.section || '—'}</td>
                  <td className="p-3">
                    <select value={row.action} onChange={(event) => set({ action: event.target.value as ReEnrollAction })} className="border rounded-xl px-2 py-1">
                      <option value="promote">উত্তীর্ণ</option>
                      <option value="repeat">একই ক্লাস</option>
                      <option value="leave">ছাড়বে</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <select disabled={row.action !== 'promote'} value={row.nextClass} onChange={(event) => set({ nextClass: event.target.value })} className="border rounded-xl px-2 py-1">
                      {CLASS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </td>
                  <td className="p-3">
                    <select disabled={row.action === 'leave'} value={row.nextShift} onChange={(event) => set({ nextShift: event.target.value as StudentShift })} className="border rounded-xl px-2 py-1">
                      {SHIFT_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
