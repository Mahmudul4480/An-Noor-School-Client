import React from 'react';
import { ApprovalsPanel } from './accounts/ApprovalsPanel';
import { CLASS_OPTIONS, sectionsForClass } from '../lib/schoolConstants';
import { createTeacherAccount } from '../lib/staffAccess';
import { TeacherAccessPanel } from './TeacherAccessPanel';
import { getCurrentActorLabel } from '../lib/actor';
import { showToast } from '../lib/toast';
import { userErrorMessage } from '../lib/errorMessages';
import { StaffCategoryBoard } from './staff/StaffCategoryBoard';
import { useT } from '../i18n';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };

export function ManagerDashboard() {
  const { t } = useT();
  const [tab, setTab] = React.useState<'approvals' | 'teacher' | 'staff'>('approvals');
  return (
    <div className="p-6 space-y-6" style={bn}>
      <div className="flex gap-2">
        <button type="button" data-readonly-allow onClick={() => setTab('approvals')} className={`px-4 py-2 rounded-xl text-xs font-black ${tab === 'approvals' ? 'bg-school-blue text-white' : 'bg-white border'}`}>{t('manager.approvals')}</button>
        <button type="button" data-readonly-allow onClick={() => setTab('teacher')} className={`px-4 py-2 rounded-xl text-xs font-black ${tab === 'teacher' ? 'bg-school-blue text-white' : 'bg-white border'}`}>{t('manager.teacherAccount')}</button>
        <button type="button" data-readonly-allow onClick={() => setTab('staff')} className={`px-4 py-2 rounded-xl text-xs font-black ${tab === 'staff' ? 'bg-school-blue text-white' : 'bg-white border'}`}>{t('manager.staff')}</button>
      </div>
      {tab === 'approvals' ? (
        <ApprovalsPanel viewerDepartment="manager" actorName={getCurrentActorLabel('Manager')} />
      ) : tab === 'staff' ? (
        <StaffCategoryBoard />
      ) : (
        <div className="space-y-6">
          <TeacherCreateForm />
          <TeacherAccessPanel />
        </div>
      )}
    </div>
  );
}

function TeacherCreateForm() {
  const [form, setForm] = React.useState({ name: '', mobile: '', className: 'Play', section: 'Rawdah', password: '' });
  const [bad, setBad] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const sections = sectionsForClass(form.className);

  const set = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value, ...(key === 'className' ? { section: sectionsForClass(value)[0] || '' } : {}) }));
    if (bad === key) setBad('');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const missing = !form.name.trim() ? 'name' : !form.mobile.trim() ? 'mobile' : !form.className ? 'className' : form.password.trim().length < 6 ? 'password' : '';
    if (missing) {
      setBad(missing);
      showToast('error', 'ঘরটি পূরণ করুন', 'লাল দাগ দেওয়া ঘর ঠিক করুন।');
      return;
    }
    setBusy(true);
    try {
      await createTeacherAccount(form);
      showToast('success', 'শিক্ষক অ্যাকাউন্ট অপেক্ষমাণ', 'প্রিন্সিপাল অনুমোদন না করা পর্যন্ত লগইন বন্ধ থাকবে।');
      setForm({ name: '', mobile: '', className: form.className, section: form.section, password: '' });
    } catch (err) {
      const message = userErrorMessage(err, 'তৈরি করা যায়নি।');
      setBad(message.includes('মোবাইল') ? 'mobile' : message.includes('পাসওয়ার্ড') ? 'password' : message.includes('ক্লাস') ? 'className' : 'name');
      showToast('error', 'শিক্ষক অ্যাকাউন্ট', message);
    } finally {
      setBusy(false);
    }
  };

  const field = (key: string) => `mt-2 w-full rounded-2xl border px-4 py-3 text-sm font-bold outline-none ${bad === key ? 'border-red-500 ring-2 ring-red-200' : 'border-school-border'}`;

  return (
    <form onSubmit={submit} noValidate className="bg-white rounded-[2rem] p-8 border border-school-border space-y-4 max-w-xl">
      <h3 className="text-lg font-black text-school-blue">নতুন শিক্ষক</h3>
      <p className="text-xs text-school-muted">ম্যানেজার নাম, মোবাইল, ক্লাস ও প্রথম পাসওয়ার্ড দেবেন। অ্যাকাউন্ট অপেক্ষমাণ থাকে।</p>
      <label className="block text-xs font-bold">নাম<input className={field('name')} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label className="block text-xs font-bold">মোবাইল (০১XXXXXXXXX)<input className={field('mobile')} value={form.mobile} onChange={(e) => set('mobile', e.target.value)} inputMode="numeric" /></label>
      <label className="block text-xs font-bold">ক্লাস
        <select className={field('className')} value={form.className} onChange={(e) => set('className', e.target.value)}>
          {CLASS_OPTIONS.map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>
      {sections.length > 0 && (
        <label className="block text-xs font-bold">শাখা
          <select className={field('section')} value={form.section} onChange={(e) => set('section', e.target.value)}>
            {sections.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      )}
      <label className="block text-xs font-bold">প্রথম পাসওয়ার্ড<input type="password" className={field('password')} value={form.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" /></label>
      <button type="submit" disabled={busy} className="px-5 py-3 rounded-2xl bg-school-gold text-school-blue text-xs font-black disabled:opacity-60">তৈরি করুন</button>
    </form>
  );
}
