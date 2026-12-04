import React from 'react';
import { fetchStaffAccessList, setTeacherEnabled } from '../lib/staffAccess';
import { showToast } from '../lib/toast';
import { userErrorMessage } from '../lib/errorMessages';
import { formatDateTime } from '../lib/utils';
import type { StaffAccessGrant } from '../types';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };
const STATUS: Record<string, string> = {
  active: 'চালু',
  disabled: 'বন্ধ',
  pending: 'অনুমোদনের অপেক্ষায়',
  rejected: 'বাতিল',
  revoked: 'বন্ধ',
};

export function TeacherAccessPanel() {
  const [grants, setGrants] = React.useState<StaffAccessGrant[]>([]);
  const [busy, setBusy] = React.useState('');

  const load = React.useCallback(async () => {
    const rows = await fetchStaffAccessList();
    setGrants(rows.filter((row) => row.role === 'teacher'));
  }, []);

  React.useEffect(() => {
    load().catch((err) => showToast('error', 'শিক্ষক তালিকা', userErrorMessage(err)));
  }, [load]);

  const toggle = async (grant: StaffAccessGrant, enabled: boolean) => {
    setBusy(grant.email);
    try {
      await setTeacherEnabled(grant.email, enabled);
      showToast('success', enabled ? 'অ্যাক্সেস চালু' : 'অ্যাক্সেস বন্ধ', grant.name);
      await load();
    } catch (err) {
      showToast('error', 'শিক্ষক অ্যাক্সেস', userErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="bg-white rounded-[2rem] border border-school-border p-6 space-y-4" style={bn}>
      <h3 className="text-lg font-black text-school-blue">শিক্ষক অ্যাক্সেস</h3>
      <p className="text-xs text-school-muted">প্রিন্সিপাল, ম্যানেজিং পার্টনার এবং ম্যানেজার চালু থাকা শিক্ষককে বন্ধ করতে পারেন, এবং আবার চালু করতে পারেন।</p>
      {grants.length === 0 ? (
        <p className="text-sm text-school-muted">এখনো কোনো শিক্ষক অ্যাকাউন্ট নেই।</p>
      ) : (
        <div className="space-y-2">
          {grants.map((grant) => {
            const live = grant.status === 'active';
            const closed = grant.status === 'disabled' || grant.status === 'revoked';
            return (
              <div key={grant.email} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50">
                <div>
                  <p className="text-sm font-black text-school-blue">{grant.name}</p>
                  <p className="text-[11px] font-bold text-school-muted">
                    {grant.mobile || '—'} · {grant.className || 'ক্লাস নেই'}{grant.section ? ` / ${grant.section}` : ''} · {STATUS[grant.status] || grant.status}
                    {grant.revokedAt ? ` · ${formatDateTime(grant.revokedAt)}` : ''}
                  </p>
                </div>
                {live && (
                  <button type="button" disabled={busy === grant.email} onClick={() => { void toggle(grant, false); }} className="px-4 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-black disabled:opacity-60">বন্ধ করুন</button>
                )}
                {closed && (
                  <button type="button" disabled={busy === grant.email} onClick={() => { void toggle(grant, true); }} className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black disabled:opacity-60">আবার চালু</button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
