import React from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { STAFF_GROUPS, countStaffGroups, staffGroupOf, type StaffGroupId } from '../../lib/staffGroups';
import type { StaffMember } from '../../types';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };

/** Counts and a filtered list for শিক্ষক, স্টাফ and অফিস অ্যাডমিন. One board per screen. */
export function StaffCategoryBoard() {
  const [people, setPeople] = React.useState<StaffMember[] | null>(null);
  const [group, setGroup] = React.useState<StaffGroupId | 'all'>('all');
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'schoolStaff')), (snap) => {
      setPeople(snap.docs.map((document) => ({ ...(document.data() as StaffMember), id: document.id })));
      setError(false);
    }, () => setError(true));
    return unsub;
  }, []);

  const active = (people ?? []).filter((person) => !person.status || person.status === 'active');
  const counts = countStaffGroups(active);
  const shown = active.filter((person) => group === 'all' || staffGroupOf(person) === group);

  return (
    <div className="space-y-4" style={bn}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button type="button" onClick={() => setGroup('all')} className={`rounded-2xl p-4 text-left border ${group === 'all' ? 'bg-school-blue text-white' : 'bg-white'}`}>
          <p className="text-xs font-bold opacity-80">সক্রিয় মোট</p>
          <p className="text-2xl font-black">{people ? active.length : '…'}</p>
        </button>
        {STAFF_GROUPS.map((item) => (
          <button key={item.id} type="button" onClick={() => setGroup(item.id)} className={`rounded-2xl p-4 text-left border ${group === item.id ? 'bg-school-blue text-white' : 'bg-white'}`}>
            <p className="text-xs font-bold opacity-80">{item.label}</p>
            <p className="text-2xl font-black">{people ? counts[item.id] : '…'}</p>
          </button>
        ))}
      </div>
      {error && <p className="text-sm font-bold text-red-600">স্টাফ তালিকা লোড করা যায়নি</p>}
      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-school-muted">
              <th className="p-3">নাম</th>
              <th className="p-3">বিভাগ</th>
              <th className="p-3">পদবি</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr><td colSpan={3} className="p-6 text-center text-school-muted">এই বিভাগে কেউ নেই</td></tr>
            ) : shown.map((person) => (
              <tr key={person.id} className="border-t">
                <td className="p-3 font-bold text-school-blue">{person.name}</td>
                <td className="p-3">{STAFF_GROUPS.find((item) => item.id === staffGroupOf(person))?.label}</td>
                <td className="p-3">{person.designation || person.category || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
