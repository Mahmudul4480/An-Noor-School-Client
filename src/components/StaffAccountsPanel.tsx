import React from 'react';
import { Loader2, Mail } from 'lucide-react';
import { STAFF_MAILBOXES } from '../lib/roles';
import { createStaffMailbox, fetchStaffAccessList } from '../lib/staffAccess';
import { showToast } from '../lib/toast';
import { userErrorMessage } from '../lib/errorMessages';
import type { StaffAccessGrant } from '../types';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };

export function StaffAccountsPanel() {
  const [grants, setGrants] = React.useState<StaffAccessGrant[]>([]);
  const [busy, setBusy] = React.useState('');
  const [error, setError] = React.useState('');

  const load = React.useCallback(async () => {
    try {
      setGrants(await fetchStaffAccessList());
    } catch (err) {
      setError(userErrorMessage(err, 'তালিকা লোড করা যায়নি।'));
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const create = async (email: string) => {
    setBusy(email);
    setError('');
    try {
      await createStaffMailbox(email);
      showToast('success', 'রিসেট ইমেইল পাঠানো হয়েছে', 'পাসওয়ার্ড কোথাও রাখা হয়নি। মেলবক্সের মালিক নিজে পাসওয়ার্ড বসাবেন।');
      await load();
    } catch (err) {
      const message = userErrorMessage(err, 'অ্যাকাউন্ট তৈরি করা যায়নি।');
      setError(message);
      showToast('error', 'স্টাফ অ্যাকাউন্ট', message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-6" style={bn}>
      <div className="bg-gradient-to-br from-school-blue to-blue-900 text-white rounded-[2.5rem] p-8">
        <h3 className="text-2xl font-black">স্টাফ অ্যাকাউন্ট</h3>
        <p className="text-sm mt-2 opacity-80 max-w-2xl">
          প্রতিটি স্কুল ইমেইল আলাদা লগইন। অ্যাকাউন্ট তৈরি হলে Firebase পাসওয়ার্ড-রিসেট ইমেইল যায়। পাসওয়ার্ড এই স্ক্রিনে দেখানো হয় না।
        </p>
      </div>
      {error && <p className="text-sm font-bold text-red-600">{error}</p>}
      <div className="bg-white rounded-[2rem] border border-school-border overflow-hidden">
        {STAFF_MAILBOXES.map((row) => {
          const grant = grants.find((item) => item.email === row.email);
          return (
            <div key={row.email} className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-5 border-b border-slate-100">
              <div>
                <p className="font-black text-school-blue">{row.label}</p>
                <p className="text-sm text-school-muted">{row.email}</p>
                <p className="text-xs mt-1">{grant ? `ভূমিকা: ${grant.role} · ${grant.status === 'active' ? 'সক্রিয়' : grant.status}` : 'এখনো তৈরি হয়নি'}</p>
              </div>
              <button
                type="button"
                data-mutate
                disabled={busy === row.email}
                onClick={() => create(row.email)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-school-gold text-school-blue text-xs font-black disabled:opacity-60"
              >
                {busy === row.email ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                তৈরি ও রিসেট ইমেইল
              </button>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-school-muted">info@ শুধু যোগাযোগের ঠিকানা। এর কোনো ERP লগইন নেই।</p>
    </div>
  );
}
