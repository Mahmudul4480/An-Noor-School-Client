import { ClassCountCards } from './common/ClassCountCards';
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  DollarSign, 
  FileText, 
  PieChart, 
  ArrowDownRight, 
  Clock,
  Users,
  ShieldCheck,
  Building2,
  Wallet,
  Landmark,
  Smartphone,
  Globe,
  Receipt,
  FileBarChart,
  Lock,
  Tags,
  ClipboardCheck,
  TrendingUp,
  Boxes,
  Briefcase,
  GraduationCap,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn, formatSignedBdt } from '../lib/utils';
import { StudentManagement } from './StudentManagement';
import { AdmissionsPanel } from './accounts/AdmissionsPanel';
import { ExpensePanel } from './accounts/ExpensePanel';
import { LedgerPanel } from './accounts/LedgerPanel';
import { DirectorReportPanel } from './accounts/DirectorReportPanel';
import { DayClosePanel } from './accounts/DayClosePanel';
import { CategoryRequestPanel } from './accounts/CategoryRequestPanel';
import { AssetRegistryPanel } from './accounts/AssetRegistryPanel';
import { InvoicingPanel } from './accounts/InvoicingPanel';
import { IncomePanel } from './accounts/IncomePanel';
import { InventoryPanel } from './accounts/InventoryPanel';
import { ApprovalsPanel } from './accounts/ApprovalsPanel';
import { TuitionReductionPanel } from './accounts/TuitionReductionPanel';
import { ReEnrollmentPanel } from './accounts/ReEnrollmentPanel';
import { ResultsOfficePanel } from './accounts/ResultsOfficePanel';
import { useT } from '../i18n';
import { StaffHrPanel } from './staff/StaffHrPanel';
import { getFinancialOverview } from '../lib/reports';
import type { FinancialOverview } from '../types';

const LEDGER_TYPE_ICON: Record<string, React.ReactNode> = {
  cash: <Wallet size={18} />,
  bank: <Landmark size={18} />,
  mobile: <Smartphone size={18} />,
  online: <Globe size={18} />,
};

export const AccountsDashboard = ({
  activeSection = 'overview',
}: {
  activeSection?: string;
}) => {
  const { t } = useT();
  const [activeSubTab, setActiveSubTab] = React.useState(activeSection);
  const [overview, setOverview] = React.useState<FinancialOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = React.useState(true);

  React.useEffect(() => {
    setActiveSubTab(activeSection);
  }, [activeSection]);

  React.useEffect(() => {
    if (activeSubTab !== 'overview') return;

    let cancelled = false;
    setOverviewLoading(true);
    getFinancialOverview()
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch(() => {
        if (!cancelled) setOverview(null);
      })
      .finally(() => {
        if (!cancelled) setOverviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSubTab]);

  const formatBdt = (amount: number) => `৳ ${amount.toLocaleString('en-BD')}`;

  const stats = overview
    ? [
        { label: 'Net Liquidity', value: formatBdt(overview.netLiquidity), icon: <DollarSign size={20} />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
        { label: 'Monthly Expense', value: formatBdt(overview.monthlyExpense), icon: <ArrowDownRight size={20} />, color: 'text-red-500', bg: 'bg-red-50' },
        { label: 'Uncollected Dues', value: formatBdt(overview.uncollectedDues), icon: <Clock size={20} />, color: 'text-school-gold', bg: 'bg-amber-50' },
        { label: 'Asset Value', value: formatBdt(overview.assetValue), icon: <Building2 size={20} />, color: 'text-school-blue', bg: 'bg-blue-50' },
      ]
    : [];

  const ledgerBalances = overview?.accountBalances ?? [];
  const chartData = overview?.monthlyFlow ?? [];

  const tabs = [
    { id: 'overview', label: t('nav.financials'), icon: <PieChart size={16} /> },
    { id: 'students', label: t('nav.students'), icon: <Users size={16} /> },
    { id: 'hr', label: t('nav.hr'), icon: <Briefcase size={16} /> },
    { id: 'admissions', label: t('nav.admissions'), icon: <ClipboardCheck size={16} /> },
    { id: 'tuition-cut', label: t('nav.tuitionReduction'), icon: <Tags size={16} /> },
    { id: 'reenrollment', label: t('nav.reenrollment'), icon: <Users size={16} /> },
    { id: 'results', label: t('nav.results'), icon: <GraduationCap size={16} /> },
    { id: 'billing', label: t('nav.invoicing'), icon: <FileText size={16} /> },
    { id: 'income', label: t('nav.income'), icon: <TrendingUp size={16} /> },
    { id: 'expenses', label: t('nav.expenses'), icon: <Receipt size={16} /> },
    { id: 'inventory', label: t('nav.inventory'), icon: <Boxes size={16} /> },
    { id: 'ledger', label: t('nav.ledger'), icon: <Landmark size={16} /> },
    { id: 'assets', label: t('nav.assets'), icon: <Building2 size={16} /> },
    { id: 'report', label: t('nav.directorReport'), icon: <FileBarChart size={16} /> },
    { id: 'dayclose', label: t('nav.dayClose'), icon: <Lock size={16} /> },
    { id: 'categories', label: t('nav.categories'), icon: <Tags size={16} /> },
    { id: 'approvals', label: t('nav.approvals'), icon: <ShieldCheck size={16} /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <ClassCountCards />
      {/* Sub-Navigation */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-[1.5rem] border border-school-border shadow-sm overflow-x-auto whitespace-nowrap custom-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all",
              activeSubTab === tab.id 
                ? "bg-school-blue text-white shadow-lg shadow-blue-900/10" 
                : "text-school-muted hover:bg-slate-50 hover:text-school-blue"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === 'overview' && (
          <motion.div 
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {overviewLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="bg-white p-6 rounded-[2rem] border border-school-border shadow-sm animate-pulse">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 mb-4" />
                    <div className="h-3 w-24 bg-slate-100 rounded mb-2" />
                    <div className="h-6 w-32 bg-slate-100 rounded" />
                  </div>
                ))
              ) : (
                stats.map((stat, idx) => (
                  <div key={idx} className="bg-white p-6 rounded-[2rem] border border-school-border shadow-sm flex items-center gap-4">
                    <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", stat.bg, stat.color)}>
                      {stat.icon}
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-school-muted uppercase tracking-widest">{stat.label}</p>
                      <p className="text-xl font-black text-school-blue">{stat.value}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-[2.5rem] p-8 border border-school-border shadow-sm h-[400px]">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xs font-black text-school-blue uppercase tracking-widest">Revenue Flow (Actual)</h3>
                  <div className="flex gap-2">
                    <span className="flex items-center gap-1 text-[10px] font-black text-school-blue"><div className="w-2 h-2 rounded-full bg-school-blue" /> Collections</span>
                    <span className="flex items-center gap-1 text-[10px] font-black text-school-muted"><div className="w-2 h-2 rounded-full bg-slate-300" /> Expenses</span>
                  </div>
                </div>
                {overviewLoading ? (
                  <div className="h-[85%] flex items-center justify-center text-xs font-bold text-school-muted uppercase tracking-widest">
                    {t('empty.loading')}
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="h-[85%] flex items-center justify-center text-xs font-bold text-school-muted uppercase tracking-widest">
                    {t('empty.none')}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="85%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(value) => `${Number(value) / 1000}k`} />
                      <Tooltip
                        contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number) => [`৳ ${value.toLocaleString('en-BD')}`, '']}
                      />
                      <Area type="step" dataKey="revenue" stroke="#1E3A8A" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" name="Collections" />
                      <Area type="monotone" dataKey="expense" stroke="#94a3b8" strokeWidth={2} fill="transparent" strokeDasharray="5 5" name="Expenses" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="bg-white rounded-[2.5rem] p-8 border border-school-border shadow-sm flex flex-col h-[400px]">
                <h3 className="text-xs font-black text-school-blue uppercase tracking-widest mb-6 flex items-center gap-2">
                  <Landmark size={16} className="text-school-gold" />
                  Multi-Channel Ledgers
                </h3>
                <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                  {overviewLoading ? (
                    <p className="text-xs text-school-muted font-medium text-center py-8">Loading accounts...</p>
                  ) : ledgerBalances.length === 0 ? (
                    <p className="text-xs text-school-muted font-medium text-center py-8">No ledger accounts yet</p>
                  ) : (
                    ledgerBalances.map(({ account, balance }) => (
                      <div key={account.id} className="group p-4 rounded-2xl border border-slate-50 hover:border-school-gold/30 hover:bg-slate-50 transition-all">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center",
                              account.type === 'cash' ? "bg-amber-50 text-school-gold" : account.type === 'bank' ? "bg-blue-50 text-school-blue" : account.type === 'online' ? "bg-violet-50 text-violet-600" : "bg-pink-50 text-pink-500"
                            )}>
                              {LEDGER_TYPE_ICON[account.type]}
                            </div>
                            <p className="text-[11px] font-black text-school-blue uppercase tracking-tight">{account.name}</p>
                          </div>
                          <p className={cn('text-xs font-black', balance < 0 ? 'text-red-600' : 'text-school-blue')}>
                            {formatSignedBdt(balance)}
                          </p>
                        </div>
                        <div className="flex justify-between items-center text-[9px] font-bold text-school-muted uppercase tracking-tighter">
                          <span>{account.type.toUpperCase()}</span>
                          <span className={balance < 0 ? 'text-red-500' : 'text-emerald-500'}>
                            {balance < 0 ? 'Overdrawn' : 'Active'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <button
                  onClick={() => setActiveSubTab('ledger')}
                  className="mt-6 py-3 bg-slate-50 border border-slate-100 text-school-blue text-[9px] font-black rounded-xl uppercase tracking-widest hover:bg-slate-100 transition-colors"
                >
                  Manage Accounts & Transfers
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeSubTab === 'students' && (
          <motion.div
            key="students"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <StudentManagement />
          </motion.div>
        )}

        {activeSubTab === 'hr' && (
          <motion.div key="hr" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <StaffHrPanel />
          </motion.div>
        )}

        {activeSubTab === 'admissions' && (
          <motion.div
            key="admissions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AdmissionsPanel />
          </motion.div>
        )}

        {activeSubTab === 'tuition-cut' && (
          <motion.div key="tuition-cut" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <TuitionReductionPanel />
          </motion.div>
        )}

        {activeSubTab === 'reenrollment' && (
          <motion.div key="reenrollment" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <ReEnrollmentPanel />
          </motion.div>
        )}

        {activeSubTab === 'results' && (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <ResultsOfficePanel />
          </motion.div>
        )}

        {activeSubTab === 'billing' && (
          <motion.div key="billing" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <InvoicingPanel />
          </motion.div>
        )}

        {activeSubTab === 'income' && (
          <motion.div key="income" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <IncomePanel />
          </motion.div>
        )}

        {activeSubTab === 'expenses' && (
          <motion.div
            key="expenses"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <ExpensePanel />
          </motion.div>
        )}

        {activeSubTab === 'inventory' && (
          <motion.div key="inventory" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <InventoryPanel />
          </motion.div>
        )}

        {activeSubTab === 'ledger' && (
          <motion.div
            key="ledger"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <LedgerPanel />
          </motion.div>
        )}

        {activeSubTab === 'report' && (
          <motion.div
            key="report"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <DirectorReportPanel />
          </motion.div>
        )}

        {activeSubTab === 'dayclose' && (
          <motion.div key="dayclose" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <DayClosePanel />
          </motion.div>
        )}

        {activeSubTab === 'categories' && (
          <motion.div key="categories" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <CategoryRequestPanel />
          </motion.div>
        )}

        {activeSubTab === 'assets' && (
          <motion.div key="assets" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <AssetRegistryPanel />
          </motion.div>
        )}

        {activeSubTab === 'approvals' && (
          <motion.div key="approvals" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <ApprovalsPanel viewerDepartment="accounts" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
