import React from 'react';
import { fetchAttendanceSheet } from '../../lib/teaching';
import { fetchResultsForKey } from '../../lib/classWork';
import { coordinatorDuties, fetchStaffMembers, teachersUnderClass } from '../../lib/staff';
import { classSectionLabel } from '../../lib/schoolConstants';
import { scopeKey } from '../../lib/teacherTasks';
import { dhakaToday } from '../../lib/utils';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import type { StaffMember } from '../../types';
import { card, h } from './types';

export function CoordinatorOverview({ coordinator }: { coordinator: StaffMember }) {
  const duties = coordinatorDuties(coordinator);
  const [rows, setRows] = React.useState<{ label: string; present: number; total: number; pending: number; teachers: string[] }[]>([]);
  const dutyKey = duties.map((duty) => duty.id).join('|');

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const people = await fetchStaffMembers().catch(() => [coordinator]);
        const today = dhakaToday();
        const next = await Promise.all(duties.map(async (duty) => {
          const label = classSectionLabel(duty.className, duty.section);
          const key = scopeKey(duty.className || '', duty.section);
          const [sheet, results] = await Promise.all([
            fetchAttendanceSheet(today, key).catch(() => null),
            fetchResultsForKey(key).catch(() => []),
          ]);
          const teachers = teachersUnderClass(people, label, coordinator.id).map((person) => person.name);
          return {
            label,
            present: sheet?.counts?.present ?? 0,
            total: sheet?.total ?? 0,
            pending: results.filter((item) => item.status !== 'submitted').length,
            teachers,
          };
        }));
        if (alive) setRows(next);
      } catch (err) {
        showToast('error', 'কোঅর্ডিনেটর সারাংশ', userErrorMessage(err));
      }
    })();
    return () => { alive = false; };
  }, [coordinator.id, dutyKey]);

  return (
    <div className={`${card} space-y-4`}>
      <h3 className={h}>কোঅর্ডিনেট করা ক্লাস</h3>
      {rows.length === 0 ? <p className="text-sm text-school-muted">এখনো কোনো ক্লাস দেওয়া হয়নি।</p> : rows.map((row) => (
        <div key={row.label} className="p-4 rounded-2xl bg-slate-50 space-y-1">
          <p className="text-sm font-black text-school-blue">{row.label}</p>
          <p className="text-[12px] font-bold text-school-muted">আজকের উপস্থিতি: {row.total ? `${row.present} / ${row.total}` : 'এখনো নেওয়া হয়নি'}</p>
          <p className="text-[12px] font-bold text-school-muted">অসম্পূর্ণ ফলাফল: {row.pending}</p>
          <p className="text-[12px] font-bold text-school-muted">শিক্ষক: {row.teachers.length ? row.teachers.join(', ') : 'এখনো নেই'}</p>
        </div>
      ))}
    </div>
  );
}
