import React from 'react';
import { motion } from 'motion/react';
import { Lock, ArrowRight, UserCheck, Shield, BookOpen, GraduationCap, Calculator, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { UserRole } from './types';
import {
  demoLogin,
  firebaseLogin,
  getFirebaseAuthErrorMessage,
  isDemoLoginEnabled,
} from './lib/auth';
import {
  currentHostKind,
  OFFICE_PASSWORD_MESSAGE,
  passwordResetMode,
  RESET_EMAIL_SENT_MESSAGE,
} from './lib/hosts';
import { isPublicContactEmail } from './lib/roles';
import { sendLoginResetEmail } from './lib/provisionAuth';
import { webmailUrl } from './lib/webmail';
import { showToast } from './lib/toast';
import { userErrorMessage } from './lib/errorMessages';
import { useT } from './i18n';
import { LanguageToggle } from './components/common/LanguageToggle';

const LoginPage = () => {
  const { t } = useT();
  const navigate = useNavigate();
  const [role, setRole] = React.useState<UserRole>('guardian');
  const [formData, setFormData] = React.useState({
    userId: '',
    password: '',
  });
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [badField, setBadField] = React.useState<'userId' | 'password' | ''>('');
  const hostKind = currentHostKind();
  const [entry, setEntry] = React.useState<'guardian' | 'staff' | 'teacher'>(hostKind === 'admin' ? 'staff' : 'guardian');
  const teacherEntry = entry === 'teacher';
  const showStaffChoices = hostKind === 'admin' || hostKind === 'open';
  const mobileEntry = hostKind === 'public' || entry !== 'staff';
  const [gate, setGate] = React.useState<'erp' | 'mail'>('erp');

  const roles = [
    { id: 'guardian', label: 'Guardian', icon: <GraduationCap size={18} /> },
    { id: 'teacher', label: 'Teacher', icon: <BookOpen size={18} /> },
    { id: 'accounts', label: 'Accounts', icon: <Calculator size={18} /> },
    { id: 'principal', label: 'Principal', icon: <Shield size={18} /> },
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!formData.userId.trim()) {
        setBadField('userId');
        throw new Error(teacherEntry ? 'মোবাইল নম্বর লিখুন।' : 'ইমেইল বা মোবাইল লিখুন।');
      }
      if (isDemoLoginEnabled) {
        demoLogin(formData.userId, role);
      } else {
        await firebaseLogin(formData.userId, formData.password, { asTeacher: teacherEntry });
      }
      navigate('/dashboard');
    } catch (err) {
      const message = getFirebaseAuthErrorMessage(err);
      setError(message);
      setBadField(message.includes('পাসওয়ার্ড') || message.includes('password') ? 'password' : 'userId');
      showToast('error', 'লগইন হয়নি', message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (passwordResetMode(hostKind, entry) === 'office') {
      showToast('warning', 'স্কুলে যোগাযোগ করুন', OFFICE_PASSWORD_MESSAGE);
      return;
    }
    const email = formData.userId.trim();
    if (!email || !email.includes('@') || isPublicContactEmail(email)) {
      setBadField('userId');
      showToast('error', 'ইমেইল লিখুন', isPublicContactEmail(email)
        ? 'info@ শুধু যোগাযোগের ঠিকানা। এই ইমেইলে পাসওয়ার্ড রিসেট নেই।'
        : 'স্টাফ ইমেইল লিখুন। লাল দাগ দেওয়া ঘরটি ঠিক করুন।');
      return;
    }
    setLoading(true);
    try {
      await sendLoginResetEmail(email);
      setBadField('');
      showToast('success', 'ইমেইল পাঠানো হয়েছে', RESET_EMAIL_SENT_MESSAGE);
    } catch (err) {
      setBadField('userId');
      showToast('error', 'ইমেইল যায়নি', userErrorMessage(err, 'আবার চেষ্টা করুন।'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-school-light-gray flex items-center justify-center p-4">
      <div className="fixed top-4 right-4 z-20"><LanguageToggle /></div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex flex-col items-center gap-4 mb-8 group">
            <motion.img
              src="https://i.postimg.cc/15vr8swG/Logo-For-SMC-02.png"
              alt="An-Noor Logo"
              className="h-[120px] w-auto drop-shadow-xl"
              referrerPolicy="no-referrer"
              animate={{ y: [0, -10, 0] }}
              whileHover={{ scale: 1.1, rotate: [0, -2, 2, -2, 0] }}
              transition={{
                y: { repeat: Infinity, duration: 2, ease: 'easeInOut' },
                rotate: { type: 'tween', duration: 0.5 },
                scale: { type: 'spring', stiffness: 400 },
              }}
            />
            <div className="text-center">
              <h1 className="text-2xl font-black text-school-blue leading-none tracking-tighter uppercase">
                An-Noor
              </h1>
              <p className="text-[12px] text-school-muted font-black uppercase tracking-widest mt-1">
                {t('login.title')}
              </p>
            </div>
          </Link>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border">
            {isDemoLoginEnabled ? (
              <span className="text-emerald-700 bg-emerald-50 border-emerald-200 px-3 py-1 rounded-full">
                Demo Mode — All dashboards accessible
              </span>
            ) : (
              <span className="text-school-blue bg-blue-50 border-school-border px-3 py-1 rounded-full">
                Production — Principal-granted Accounts access
              </span>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl shadow-blue-900/10 border-2 border-school-border">
          {showStaffChoices && (
            <div className="grid grid-cols-2 gap-3 mb-6" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
              {([
                ['erp', t('login.erp')],
                ['mail', t('login.mail')],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setGate(id)}
                  className={`px-4 py-4 rounded-2xl text-sm font-black ${gate === id ? 'bg-school-blue text-white' : 'bg-slate-50 text-school-muted border'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {gate === 'mail' && showStaffChoices ? (
            <div className="space-y-4 text-center" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
              <p className="text-sm font-bold text-school-blue">@annoorinternationalschool.com মেইলবক্স</p>
              <a
                href={webmailUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center w-full py-4 bg-school-gold text-school-blue rounded-2xl font-black"
              >
                ওয়েবমেইল খুলুন
              </a>
            </div>
          ) : (
          <>
          {isDemoLoginEnabled && (
            <div className="grid grid-cols-2 gap-3 mb-8">
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id as UserRole)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                    role === r.id
                      ? 'bg-school-blue text-white shadow-lg shadow-blue-900/20'
                      : 'bg-slate-50 text-school-muted hover:bg-slate-100 hover:text-school-blue border border-slate-100'
                  }`}
                >
                  {r.icon}
                  {r.label}
                </button>
              ))}
            </div>
          )}

          {showStaffChoices && !isDemoLoginEnabled && (
            <div className="grid grid-cols-2 gap-3 mb-6" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
              {([
                ['staff', t('login.staffEmail')],
                ['teacher', t('login.teacherMobile')],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setEntry(id); setBadField(''); setError(''); }}
                  className={`px-4 py-3 rounded-2xl text-xs font-black ${entry === id ? 'bg-school-blue text-white' : 'bg-slate-50 text-school-muted border'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleLogin}>
            <div>
              <label className="block text-xs font-black text-school-blue uppercase tracking-widest mb-2" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
                {isDemoLoginEnabled
                  ? role === 'guardian'
                    ? 'Guardian ID / Email'
                    : 'Employee ID / Email'
                  : mobileEntry
                    ? (hostKind === 'public' || entry === 'guardian' ? t('login.guardianMobile') : t('login.mobile'))
                    : t('login.staffEmail')}
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder={
                    isDemoLoginEnabled
                      ? role === 'guardian'
                        ? 'e.g. ANS-GRD-001'
                        : 'e.g. EMP-101'
                      : mobileEntry
                        ? 'e.g. 01712345678'
                        : 'you@school.com'
                  }
                  className={`w-full px-5 py-4 bg-slate-50 border rounded-2xl focus:ring-2 focus:ring-school-blue outline-none transition-all pl-12 font-medium ${badField === 'userId' ? 'border-red-500 ring-2 ring-red-200' : 'border-school-border'}`}
                  value={formData.userId}
                  onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                  required
                  disabled={loading}
                />
                <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-school-blue" size={20} />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label className="block text-xs font-black text-school-blue uppercase tracking-widest">
                  {t('field.password')}
                </label>
                {!isDemoLoginEnabled && (
                  <button
                    type="button"
                    onClick={() => { void handleForgot(); }}
                    className="text-xs font-bold text-school-gold hover:underline"
                    style={{ fontFamily: "'Anek Bangla', sans-serif" }}
                  >
                    {t('action.forgot')}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className={`w-full px-5 py-4 bg-slate-50 border rounded-2xl focus:ring-2 focus:ring-school-blue outline-none transition-all pl-12 pr-12 font-medium ${badField === 'password' ? 'border-red-500 ring-2 ring-red-200' : 'border-school-border'}`}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!isDemoLoginEnabled}
                  disabled={loading}
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-school-blue" size={20} />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-school-muted hover:text-school-blue"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl">
                <p className="text-xs font-bold text-red-600">{error}</p>
              </div>
            )}

            <motion.button
              type="submit"
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              disabled={loading}
              className="w-full py-4 bg-school-gold text-school-blue rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-school-blue hover:text-white transition-all shadow-lg shadow-black/10 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                t('action.signingIn')
              ) : isDemoLoginEnabled ? (
                <>
                  Log In as <span className="underline">{role}</span> <ArrowRight size={20} />
                </>
              ) : (
                <>
                  {t('action.signIn')} <ArrowRight size={20} />
                </>
              )}
            </motion.button>
          </form>

          {!isDemoLoginEnabled && (
            <div className="mt-8 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-black text-school-muted uppercase tracking-widest mb-2">
                Accounts access
              </p>
              <p className="text-[10px] text-slate-500 font-medium">
                Principal Office যে ইমেইল grant করবে, সেই ইমেইল ও Firebase password দিয়ে login করলে Accounts dashboard খুলবে। প্রতিটি কাজ সেই ID দিয়ে mark হবে।
              </p>
            </div>
          )}

          {isDemoLoginEnabled && (
            <div className="mt-8 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-black text-school-muted uppercase tracking-widest mb-3">
                Demo Access Hints
              </p>
              <div className="space-y-2 text-left">
                <p className="text-[10px] text-school-blue font-bold">
                  <span className="text-school-gold">Super Admin:</span> Use{' '}
                  <span className="underline font-black">chotan4480@gmail.com</span>
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  <span className="font-bold text-school-blue">All dashboards:</span> Super Admin login
                  করে Guardian, Teacher, Accounts, Principal — সব portal দেখতে পারবেন।
                </p>
                <p className="text-[10px] text-slate-500 font-medium">
                  <span className="font-bold text-school-blue">Password:</span> যেকোনো character ব্যবহার
                  করুন।
                </p>
              </div>
            </div>
          )}

          </>
          )}
          <div className="mt-8 pt-8 border-t border-slate-100 text-center">
            <p className="text-slate-500 text-sm">
              Contact Admin for credentials?{' '}
              <a href="#" className="text-school-blue font-bold hover:underline tracking-tight">
                Support Desk
              </a>
            </p>
          </div>
        </div>

        <p className="text-center mt-8 text-slate-400 text-xs font-medium uppercase tracking-widest">
          An-Noor International School
        </p>
      </motion.div>
    </div>
  );
};

export default LoginPage;
