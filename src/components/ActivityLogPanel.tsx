import React from 'react';
import { Loader2, ScrollText } from 'lucide-react';
import { fetchActivityLogs, type ActivityLog } from '../lib/activityLog';
import { userErrorMessage } from '../lib/errorMessages';
import { formatDateTime } from '../lib/utils';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };

export function ActivityLogPanel() {
  const [rows, setRows] = React.useState<ActivityLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [user, setUser] = React.useState('');
  const [date, setDate] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await fetchActivityLogs());
    } catch (err) {
      setError(userErrorMessage(err, 'লগ লোড করা যায়নি।'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const filtered = rows.filter((row) => {
    const who = `${row.actorEmail} ${row.actorRole} ${row.actorName || ''}`.toLowerCase();
    if (user.trim() && !who.includes(user.trim().toLowerCase())) return false;
    if (date && !(row.at || '').startsWith(date) && !(row.dhaka || '').includes(date)) return false;
    return true;
  });

  return (
    <div className="space-y-6" style={bn}>
      <div className="bg-gradient-to-br from-school-blue to-blue-900 text-white rounded-[2.5rem] p-8 shadow-xl">
        <div className="flex items-center gap-3">
          <ScrollText />
          <h3 className="text-2xl font-black">কার্যক্রম লগ</h3>
        </div>
        <p className="text-sm mt-2 opacity-80">কে, কোন ভূমিকায়, কী করেছে। লগ মুছে ফেলা বা বদলানো যায় না।</p>
      </div>

      <form data-readonly-allow className="bg-white rounded-[2rem] p-6 border border-school-border grid grid-cols-1 md:grid-cols-3 gap-4" onSubmit={(event) => event.preventDefault()}>
        <label className="block">
          <span className="text-[10px] font-black text-school-muted uppercase tracking-widest">ব্যবহারকারী</span>
          <input data-readonly-allow value={user} onChange={(event) => setUser(event.target.value)} placeholder="ইমেইল বা ভূমিকা" className="mt-2 w-full rounded-2xl border border-school-border px-4 py-3 text-sm font-bold" />
        </label>
        <label className="block">
          <span className="text-[10px] font-black text-school-muted uppercase tracking-widest">তারিখ</span>
          <input data-readonly-allow type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full rounded-2xl border border-school-border px-4 py-3 text-sm font-bold" />
        </label>
        <div className="flex items-end">
          <button data-readonly-allow type="button" onClick={load} className="px-5 py-3 rounded-2xl bg-school-blue text-white text-xs font-black uppercase">রিফ্রেশ</button>
        </div>
      </form>

      {error && <p className="text-sm font-bold text-red-600">{error}</p>}
      {loading ? (
        <div className="py-16 text-center"><Loader2 className="animate-spin mx-auto text-school-blue" /></div>
      ) : filtered.length === 0 ? (
        <p className="text-sm font-bold text-school-muted text-center py-10">কোনো লগ নেই।</p>
      ) : (
        <div className="bg-white rounded-[2rem] border border-school-border overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-school-muted font-black uppercase tracking-widest border-b">
                <th className="p-4">সময়</th>
                <th className="p-4">কে</th>
                <th className="p-4">কাজ</th>
                <th className="p-4">বিবরণ</th>
                <th className="p-4 text-right">টাকা</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id} className="border-b border-slate-100">
                  <td className="p-4 font-bold text-school-blue">{row.dhaka || formatDateTime(row.at)}</td>
                  <td className="p-4">
                    <p className="font-black text-school-blue">{row.actorEmail}</p>
                    <p className="text-school-muted">{row.actorRole}</p>
                  </td>
                  <td className="p-4 font-bold">{row.action} · {row.entity}</td>
                  <td className="p-4">{row.summary || row.entityId}</td>
                  <td className="p-4 text-right font-black">{row.amount ? `৳ ${row.amount.toLocaleString('en-BD')}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
