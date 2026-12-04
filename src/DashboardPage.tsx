import { ClassCountCards } from './components/common/ClassCountCards';
import React from 'react';
import { motion } from 'motion/react';
import { 
  LayoutDashboard, 
  User, 
  CreditCard, 
  BarChart3, 
  Bell, 
  LogOut,
  Calendar,
  ChevronRight,
  Settings,
  BookOpen,
  Shield,
  Calculator,
  Users,
  TrendingUp,
  LayoutGrid,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Mail
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { logout } from './lib/auth';
import { webmailUrl } from './lib/webmail';
import { TeacherSessionGuard } from './components/TeacherSessionGuard';
import { getCurrentActor } from './lib/actor';
import { fetchSchoolSettings, getCachedSchoolSettings } from './lib/schoolSettings';
import { UserRole } from './types';
import { GuardianDashboard } from './components/GuardianDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { AccountsDashboard } from './components/AccountsDashboard';
import { PrincipalDashboard } from './components/PrincipalDashboard';
import { PrincipalAnalyticsPage, PrincipalOpsPage, PrincipalStaffPage } from './components/principal/PrincipalPages';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SettingsPanel } from './components/SettingsPanel';
import { ManagerDashboard } from './components/ManagerDashboard';
import { ActivityLogPanel } from './components/ActivityLogPanel';
import { ReadOnlyShield } from './components/common/ReadOnlyShield';
import { isDirectorRole, isOwnerLevel } from './lib/roles';
import { claimDirectorSession } from './lib/sessions';
import { useT } from './i18n';
import { LanguageToggle } from './components/common/LanguageToggle';

const DashboardPage = () => {
  const { t } = useT();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState('overview');
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const role = (localStorage.getItem('userRole') as UserRole) || 'guardian';
  const actor = getCurrentActor();
  const [school, setSchool] = React.useState(getCachedSchoolSettings);

  React.useEffect(() => {
    fetchSchoolSettings().then(setSchool).catch(() => undefined);
  }, []);
  
  React.useEffect(() => {
    if (!isDirectorRole(role)) return;
    const beat = () => { claimDirectorSession().catch(() => undefined); };
    beat();
    const timer = window.setInterval(beat, 2 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [role]);

  // Super Admin and Director can open the other portals. Director stays read-only.
  const [currentView, setCurrentView] = React.useState<UserRole | 'activity' | null>(() => {
    if (role === 'super_admin') {
      return (localStorage.getItem('adminCurrentView') as UserRole) || null;
    }
    if (isDirectorRole(role)) {
      return (localStorage.getItem('directorCurrentView') as UserRole) || null;
    }
    if (isOwnerLevel(role)) return 'principal';
    return role;
  });

  const handleSetView = (view: UserRole | 'activity') => {
    setCurrentView(view);
    if (role === 'super_admin') {
      localStorage.setItem('adminCurrentView', view);
    }
    if (isDirectorRole(role)) {
      localStorage.setItem('directorCurrentView', view);
    }
    setActiveTab('overview');
  };

  const portalConfigs: Record<string, any> = {
    guardian: {
      name: "Omar's Guardian",
      portalName: t('portal.guardian'),
      color: "bg-school-blue",
      accent: "text-school-gold",
      icon: <GraduationCap size={40} />,
      menu: [
        { icon: <LayoutDashboard size={20} />, label: t('menu.overview'), id: "overview" },
        { icon: <User size={20} />, label: t('menu.profile'), id: "profile" },
        { icon: <CreditCard size={20} />, label: t('menu.fees'), id: "fees" },
        { icon: <BarChart3 size={20} />, label: t('menu.reports'), id: "reports" },
      ]
    },
    teacher: {
      name: "Ustaz Ahmedullah",
      portalName: t('portal.teacher'),
      color: "bg-emerald-600",
      accent: "text-emerald-400",
      icon: <BookOpen size={40} />,
      menu: [
        { icon: <LayoutDashboard size={20} />, label: t('menu.summary'), id: "overview" },
        { icon: <Users size={20} />, label: t('menu.myStudents'), id: "students" },
        { icon: <BookOpen size={20} />, label: t('menu.curriculum'), id: "curriculum" },
        { icon: <Calendar size={20} />, label: t('menu.attendance'), id: "attendance" },
      ]
    },
    accounts: {
      name: "Finance Manager",
      portalName: t('portal.accounts'),
      color: "bg-purple-600",
      accent: "text-purple-400",
      icon: <Calculator size={40} />,
      menu: [
        { icon: <LayoutDashboard size={20} />, label: t('menu.overview'), id: "overview" },
        { icon: <Calculator size={20} />, label: t('menu.collections'), id: "collections" },
        { icon: <CreditCard size={20} />, label: t('nav.expenses'), id: "expenses" },
        { icon: <BarChart3 size={20} />, label: t('menu.financials'), id: "financials" },
      ]
    },
    manager: {
      name: 'Manager',
      portalName: t('portal.manager'),
      color: 'bg-indigo-700',
      accent: 'text-indigo-200',
      icon: <Shield size={40} />,
      menu: [
        { icon: <Shield size={20} />, label: t('menu.approvals'), id: 'overview' },
      ]
    },
    director: {
      name: 'Director',
      portalName: t('portal.director'),
      color: 'bg-slate-800',
      accent: 'text-school-gold',
      icon: <Shield size={40} />,
      menu: [
        { icon: <LayoutGrid size={20} />, label: t('menu.portals'), id: 'overview' },
      ]
    },
    principal: {
      name: "Principal Office",
      portalName: t('portal.principal'),
      color: "bg-school-gold",
      accent: "text-school-blue",
      icon: <Shield size={40} />,
      menu: [
        { icon: <Shield size={20} />, label: t('menu.overview'), id: "overview" },
        { icon: <TrendingUp size={20} />, label: t('menu.analytics'), id: "analytics" },
        { icon: <Users size={20} />, label: t('menu.staff'), id: "staff" },
        { icon: <Settings size={20} />, label: t('menu.ops'), id: "ops" },
      ]
    },
    super_admin: {
      name: "Master Admin (chotan4480)",
      portalName: t('portal.super'),
      color: "bg-slate-900",
      accent: "text-school-gold",
      icon: <Sparkles size={40} />,
      menu: []
    }
  };

  const activeConfig = (currentView && portalConfigs[currentView as UserRole]) || portalConfigs[role] || portalConfigs.super_admin;

  const accountsSidebarSections: Record<string, string> = {
    overview: 'overview',
    collections: 'billing',
    expenses: 'expenses',
    financials: 'report',
  };

  const isAccountsSidebarTab = currentView === 'accounts' && activeTab in accountsSidebarSections;
  const isTeacherSidebarTab = currentView === 'teacher' && ['students', 'curriculum', 'attendance', 'duties', 'feedback', 'coordinator', 'results', 'notices'].includes(activeTab);

  const renderAdminPortal = () => (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-6xl mb-10"><ClassCountCards /></div>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="inline-flex items-center gap-3 px-4 py-2 bg-slate-900 text-school-gold rounded-full text-[10px] font-black uppercase tracking-widest mb-6 border border-school-gold/20">
          <Sparkles size={14} /> Master Power Mode Active
        </div>
        <h2 className="text-4xl font-black text-school-blue uppercase tracking-tight mb-2">{t('shell.welcomeAdmin')}</h2>
        <p className="text-school-muted font-medium uppercase tracking-widest text-xs">{t('shell.pickPortal')}</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-6xl">
        {[
          { id: 'guardian', label: 'Guardian', icon: <GraduationCap size={32} />, color: 'bg-school-blue', desc: 'অভিভাবক ড্যাশবোর্ড (ANS-2026-001 প্রিভিউ)' },
          { id: 'teacher', label: 'Teacher', icon: <BookOpen size={32} />, color: 'bg-emerald-600', desc: 'Classroom & Lessons' },
          { id: 'accounts', label: 'Accounts', icon: <Calculator size={32} />, color: 'bg-purple-600', desc: 'Fiscal & Billing' },
          { id: 'principal', label: 'Principal', icon: <Shield size={32} />, color: 'bg-school-gold text-school-blue', desc: 'School Operations' },
          { id: 'manager', label: 'Manager', icon: <Calculator size={32} />, color: 'bg-indigo-700', desc: 'ফি অনুমোদন' },
          { id: 'activity', label: 'কার্যক্রম লগ', icon: <Shield size={32} />, color: 'bg-slate-800', desc: 'কে কী করেছে' },
        ].map((p) => (
          <motion.button
            key={p.id}
            data-readonly-allow
            whileHover={{ scale: 1.05, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleSetView(p.id as UserRole | 'activity')}
            className="bg-white p-8 rounded-[2.5rem] border-2 border-school-border hover:border-school-gold shadow-xl shadow-blue-900/5 text-left group transition-all"
          >
            <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center mb-6 text-white transition-transform group-hover:rotate-6", p.color)}>
              {p.icon}
            </div>
            <h3 className="text-xl font-black text-school-blue uppercase tracking-tight mb-2">{p.label}</h3>
            <p className="text-xs text-school-muted font-medium mb-6">{p.desc}</p>
            <div className="flex items-center gap-2 text-[10px] font-black text-school-gold uppercase tracking-widest">
              Enter Portal <ArrowRight size={14} />
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );

  const renderDashboard = () => {
    if ((role === 'super_admin' || isDirectorRole(role)) && !currentView) {
      return renderAdminPortal();
    }

    if (activeTab === 'settings') {
      return <SettingsPanel portal={currentView} />;
    }

    if (currentView === 'activity') return <ActivityLogPanel />;

    if (currentView === 'principal' && (isOwnerLevel(role) || isDirectorRole(role)) && ['analytics', 'staff', 'ops'].includes(activeTab)) {
      return (
        <ErrorBoundary key={activeTab} label={`principal-${activeTab}`}>
          {activeTab === 'analytics' ? <PrincipalAnalyticsPage /> : activeTab === 'staff' ? <PrincipalStaffPage /> : <PrincipalOpsPage />}
        </ErrorBoundary>
      );
    }

    if (activeTab !== 'overview' && !isAccountsSidebarTab && !isTeacherSidebarTab) {
      return (
        <div className="h-[60vh] flex flex-col items-center justify-center text-center p-8">
          <div className="w-20 h-20 bg-slate-100 rounded-[2rem] flex items-center justify-center text-slate-300 mb-6">
             <Settings size={40} />
          </div>
          <h3 className="text-2xl font-black text-school-blue uppercase tracking-tight">{t('shell.underConstruction')}</h3>
          <p className="text-school-muted max-w-sm mt-2 font-medium">{t('shell.building', { tab: activeTab, portal: activeConfig?.portalName ?? '' })}</p>
          <button 
            onClick={() => setActiveTab('overview')}
            className="mt-8 px-8 py-3 bg-school-gold text-school-blue rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-school-blue hover:text-white transition-all shadow-lg shadow-black/10"
          >
            {t('action.back')}
          </button>
        </div>
      );
    }

    switch (currentView) {
      case 'guardian': return <GuardianDashboard previewMode={role === 'super_admin'} />;
      case 'teacher': return <TeacherDashboard activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'accounts':
        return (
          <AccountsDashboard
            activeSection={accountsSidebarSections[activeTab] ?? 'overview'}
          />
        );
      case 'manager': return <ManagerDashboard />;
      case 'principal':
      case 'managing_partner': return <PrincipalDashboard />;
      default: return <GuardianDashboard />;
    }
  };

  return (
    <ReadOnlyShield>
    <TeacherSessionGuard role={role} />
    <div className="min-h-screen bg-school-light-gray flex font-sans">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: sidebarOpen ? 260 : 80 }}
        className="bg-white border-r border-school-border flex flex-col h-screen fixed left-0 top-0 z-30 transition-all shadow-sm"
      >
        <div className="p-6 flex items-center justify-between">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <motion.img 
                src="https://i.postimg.cc/15vr8swG/Logo-For-SMC-02.png" 
                alt="Logo" 
                className="h-12 w-auto"
                referrerPolicy="no-referrer"
                whileHover={{ scale: 1.1, rotate: 5 }}
                transition={{ type: "spring", stiffness: 400 }}
              />
              <div className="flex flex-col">
                <h1 className="text-[10px] font-black text-school-blue leading-none uppercase tracking-tighter">AN-NOOR</h1>
                <span className="text-[8px] font-bold text-school-gold uppercase tracking-[0.2em] mt-1">SYSTEMS</span>
              </div>
            </div>
          )}
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 bg-school-light-gray text-school-muted rounded-lg hover:text-school-blue transition-colors"
          >
            <ChevronRight className={cn("transition-transform", sidebarOpen && "rotate-180")} />
          </button>
        </div>

        <div className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto custom-scrollbar">
          {activeConfig?.menu.map((item: any) => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false); }}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl font-bold transition-all group text-sm uppercase tracking-wide",
                activeTab === item.id 
                  ? "bg-school-blue text-white shadow-lg shadow-blue-900/10" 
                  : "text-school-muted hover:bg-school-light-gray hover:text-school-blue"
              )}
            >
              <div className={cn(activeTab === item.id ? "text-school-gold" : "text-school-muted group-hover:text-school-blue")}>
                {item.icon}
              </div>
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
          
          {(role === 'super_admin' || isDirectorRole(role)) && sidebarOpen && (
            <div className="mt-8 pt-8 border-t border-school-border px-2">
               <p className="text-[9px] font-black text-school-muted uppercase tracking-widest mb-4">{t('shell.masterControls')}</p>
               <button 
                 data-readonly-allow
                 onClick={() => {
                   setCurrentView(null);
                   localStorage.removeItem('adminCurrentView');
                   localStorage.removeItem('directorCurrentView');
                 }}
                 className="w-full flex items-center gap-4 px-4 py-3 bg-slate-900 text-school-gold rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-black/20 hover:scale-105 transition-all"
               >
                 <LayoutGrid size={18} />
                 <span>{t('action.switchView')}</span>
               </button>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-school-border space-y-4">
          {role !== 'guardian' && (
            <a
              href={webmailUrl()}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "w-full flex items-center gap-3 rounded-xl px-1 py-1 hover:bg-school-light-gray",
                !sidebarOpen && "justify-center"
              )}
              style={{ fontFamily: "'Anek Bangla', sans-serif" }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-school-blue/10 text-school-blue">
                <Mail size={20} />
              </div>
              {sidebarOpen && <span className="font-bold text-xs text-school-blue">{t('action.webmail')}</span>}
            </a>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={cn(
              "w-full flex items-center gap-3 rounded-xl transition-all",
              !sidebarOpen && "justify-center",
              activeTab === 'settings'
                ? "bg-school-blue text-white px-3 py-2 shadow-lg shadow-blue-900/10"
                : "hover:bg-school-light-gray px-1 py-1"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center",
              activeTab === 'settings'
                ? "bg-white/10 text-school-gold"
                : "bg-school-gold/10 border border-school-gold/20 text-school-blue"
            )}>
               <Settings size={20} />
            </div>
            {sidebarOpen && (
              <span className={cn(
                "font-bold text-xs uppercase tracking-widest",
                activeTab === 'settings' ? "text-white" : "text-school-muted"
              )}>{t('action.settings')}</span>
            )}
          </button>
          <button
            data-readonly-allow
            onClick={async () => {
                await logout();
                navigate('/login');
            }}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 text-school-muted hover:text-red-500 hover:bg-red-50 rounded-xl transition-all group",
              !sidebarOpen && "justify-center"
            )}
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="font-bold text-sm uppercase">{t('action.logout')}</span>}
          </button>
        </div>
      </motion.aside>
      
      <main className={cn("flex-1 pb-8 transition-all", sidebarOpen ? "ml-[260px]" : "ml-[80px]")}>
        {/* Header */}
        <header className="h-20 flex items-center justify-between px-8 sticky top-0 bg-white/80 backdrop-blur-md z-25 border-b-2 border-school-gold shadow-sm">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-black uppercase text-school-blue tracking-tight">
              {activeTab === 'settings'
                ? t('action.settings')
                : currentView === 'accounts'
                ? ({
                    overview: t('shell.accountsDashboard'),
                    collections: t('menu.collections'),
                    expenses: t('nav.expenses'),
                    financials: t('menu.financials'),
                  }[activeTab] ?? t('shell.accountsDashboard'))
                : currentView === 'teacher' && activeTab !== 'overview'
                  ? (({ students: t('menu.myStudents'), curriculum: t('menu.curriculum'), attendance: t('menu.attendance'), duties: t('menu.duties'), feedback: t('menu.feedback'), coordinator: t('menu.coordinator'), results: t('menu.results'), notices: t('menu.notices') } as Record<string, string>)[activeTab] ?? activeTab)
                : activeTab === 'overview'
                  ? t('portal.dashboard', { name: currentView || 'Admin' })
                  : activeTab}
            </h2>
          </div>
          
          <div className="flex items-center gap-6">
            <LanguageToggle />
            <div className={cn(
              "hidden md:flex text-white font-black px-5 py-2 rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-blue-900/10 border border-white/10",
              activeConfig?.color
            )}>
              {activeConfig?.portalName}
            </div>
            <div className="flex items-center gap-3 pl-6 border-l-2 border-school-border">
              <div className="text-right hidden md:block">
                <p className="text-sm font-black text-school-blue leading-none underline decoration-school-gold decoration-2 underline-offset-4">
                  {actor.name || activeConfig?.name}
                </p>
                <p className="text-[10px] text-school-muted font-bold uppercase mt-2 tracking-wider">
                  {actor.email || school.sessionLabel || school.academicYear}
                </p>
              </div>
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white border-2 border-school-gold shadow-sm", activeConfig?.color)}>
                 {currentView === 'principal' ? <Shield size={20} /> : <User size={20} />}
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="max-w-7xl mx-auto">
          {renderDashboard()}
        </div>
      </main>
    </div>
    </ReadOnlyShield>
  );
};

export default DashboardPage;
