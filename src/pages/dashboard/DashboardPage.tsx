import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ClipboardCheck,
  Users,
  UserPlus,
  HandCoins,
  PiggyBank,
  CalendarCheck,
  MinusCircle,
  PlusCircle,
  FileBarChart2,
  Wallet,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';

export function DashboardPage() {
  const navigate = useNavigate();
  const { lang, t, money, num } = useLanguage();

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => somitiService.getDashboardSummary(),
  });

  const quickActions = [
    { to: '/collections', label: t('dailyCollection'), icon: ClipboardCheck, bg: 'bg-emerald-50 text-[#087443]' },
    { to: '/members', label: t('members'), icon: Users, bg: 'bg-blue-50 text-blue-600' },
    { to: '/members/new', label: t('newMember'), icon: UserPlus, bg: 'bg-violet-50 text-violet-600' },
    { to: '/loans', label: t('loans'), icon: HandCoins, bg: 'bg-amber-50 text-amber-600' },
    { to: '/dps', label: t('dpsFdr'), icon: PiggyBank, bg: 'bg-teal-50 text-teal-600' },
    { to: '/today-accounts', label: t('todayAccounts'), icon: CalendarCheck, bg: 'bg-sky-50 text-sky-600' },
    { to: '/expenses', label: t('expenses'), icon: MinusCircle, bg: 'bg-rose-50 text-rose-600' },
    { to: '/income', label: t('income'), icon: PlusCircle, bg: 'bg-green-50 text-green-600' },
    { to: '/reports', label: t('reports'), icon: FileBarChart2, bg: 'bg-indigo-50 text-indigo-600' },
    { to: '/cash-in-hand', label: t('cashInHand'), icon: Wallet, bg: 'bg-emerald-50 text-emerald-700' },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
        <span className="text-sm">{t('loading')}</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
        {(error as Error)?.message || 'Failed to load dashboard summary.'}
      </div>
    );
  }

  const netMonthly = data.month.income - data.month.expense;

  return (
    <div className="space-y-4">
      {/* Quick Action Grid (matches screenshot 3) */}
      <section className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              onClick={() => navigate(item.to)}
              className="bg-white border border-slate-100 rounded-2xl px-2 py-3.5 flex flex-col items-center justify-center gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-emerald-200 active:scale-[0.98] transition-all"
            >
              <div className={`h-10 w-10 rounded-full flex items-center justify-center ${item.bg}`}>
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[12px] font-semibold text-slate-800 text-center leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </section>

      {/* Top 2x2 Financial KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white border border-slate-100 rounded-2xl p-3.5">
          <p className="text-[11px] font-medium text-slate-500">{t('todayCollection')}</p>
          <p className="text-lg font-bold text-[#087443] tabular-nums mt-1">
            {money(data.today.totalCollection)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
            {t('savingsDeposit')} {money(data.today.savingsDeposit, false)}
          </p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-3.5">
          <p className="text-[11px] font-medium text-slate-500">{t('cashAndBank')}</p>
          <p className="text-lg font-bold text-[#087443] tabular-nums mt-1">
            {money(data.cashAndBank)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
            {lang === 'bn' ? 'হাতে' : 'Cash'} {money(data.cashInHand, false)}
          </p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-3.5">
          <p className="text-[11px] font-medium text-slate-500">{t('loanBalance')}</p>
          <p className="text-lg font-bold text-blue-600 tabular-nums mt-1">
            {money(data.totalLoanOutstanding)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {num(data.activeLoanCount)} {lang === 'bn' ? 'টি চালু লোন' : 'active'}
          </p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-3.5">
          <p className="text-[11px] font-medium text-slate-500">{t('overdueInstallments')}</p>
          <p className="text-lg font-bold text-amber-600 tabular-nums mt-1">
            {money(data.overdueAmount)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {num(data.overdueCount)} {lang === 'bn' ? 'টি বকেয়া' : 'overdue'}
          </p>
        </div>
      </section>

      {/* Member Deposits & Active Members (matches screenshot 4) */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="bg-white border border-slate-100 rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-500 font-medium">{t('memberSavings')}</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-1">
            {money(data.totalDepositsAll)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {lang === 'bn' ? 'সঞ্চয়, ডিপিএস, এফডিআর ও শেয়ার' : 'Savings, DPS, FDR & Shares'}
          </p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-3.5">
          <p className="text-[11px] text-slate-500 font-medium">{t('activeMembers')}</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-1">
            {num(data.activeMembersCount)} {lang === 'bn' ? 'জন' : ''}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            {lang === 'bn' ? `মোট নিবন্ধিত ${num(data.totalMembers)} জন` : `Total registered: ${num(data.totalMembers)}`}
          </p>
        </div>
      </section>

      {/* Currently Active Breakdown */}
      <section className="bg-white border border-slate-100 rounded-2xl p-4">
        <h2 className="text-sm font-bold text-slate-900 mb-3">{t('currentlyActive')}</h2>
        <div className="divide-y divide-slate-100 text-sm">
          {[
            { label: t('generalLoan'), sub: money(data.loanGeneral.outstanding), count: `${num(data.loanGeneral.count)} ${lang === 'bn' ? 'টি' : ''}` },
            { label: t('ccLoan'), sub: money(data.loanCc.outstanding), count: `${num(data.loanCc.count)} ${lang === 'bn' ? 'টি' : ''}` },
            { label: t('specialLoan'), sub: money(data.loanSpecial.outstanding), count: `${num(data.loanSpecial.count)} ${lang === 'bn' ? 'টি' : ''}` },
            { label: t('dps'), sub: money(data.totalDps), count: `${num(data.dpsCount)} ${lang === 'bn' ? 'টি' : ''}` },
            { label: t('fdr'), sub: money(data.totalFdr), count: `${num(data.fdrCount)} ${lang === 'bn' ? 'টি' : ''}` },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold text-slate-800">{row.label}</p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {lang === 'bn' ? 'স্থিতি' : 'Balance'} {row.sub}
                </p>
              </div>
              <span className="font-bold text-slate-900 tabular-nums">{row.count}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Field Loan Card */}
      <section className="bg-white border border-slate-100 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-slate-900">{t('fieldLoan')}</h2>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              data.overdueCount === 0
                ? 'bg-emerald-50 text-[#087443]'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {data.overdueCount === 0
              ? t('noOverdue')
              : `${num(data.overdueCount)} ${lang === 'bn' ? 'টি বকেয়া' : 'Overdue'}`}
          </span>
        </div>
        <p className="text-2xl font-bold text-slate-900 tabular-nums">
          {money(data.totalLoanOutstanding)}
        </p>
        <p className="text-[11px] text-slate-500 mt-1">
          {lang === 'bn'
            ? `মোট বিতরণকৃত ঋণ: ${money(data.totalLoanDisbursed)}`
            : `Total Disbursed: ${money(data.totalLoanDisbursed)}`}
        </p>
      </section>

      {/* Transactions: Today & This Month (matches screenshot 5) */}
      <section className="bg-white border border-slate-100 rounded-2xl p-4 overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900 mb-3">{t('txTodayAndMonth')}</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500">
              <th className="text-left pb-2 font-semibold">{lang === 'bn' ? 'বিবরণ' : 'Category'}</th>
              <th className="text-right pb-2 font-semibold">{t('today')}</th>
              <th className="text-right pb-2 font-semibold">{t('thisMonth')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 tabular-nums">
            <tr className="font-bold text-slate-900 bg-emerald-50/40">
              <td className="py-2 pl-1 rounded-l-lg">{t('totalCollection')}</td>
              <td className="py-2 text-right">{money(data.today.totalCollection)}</td>
              <td className="py-2 pr-1 text-right rounded-r-lg">{money(data.month.totalCollection)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('savingsDeposit')}</td>
              <td className="py-2 text-right">{money(data.today.savingsDeposit)}</td>
              <td className="py-2 text-right">{money(data.month.savingsDeposit)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('loanRepayment')}</td>
              <td className="py-2 text-right">{money(data.today.loanRepayment)}</td>
              <td className="py-2 text-right">{money(data.month.loanRepayment)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('dpsDeposit')}</td>
              <td className="py-2 text-right">{money(data.today.dpsDeposit)}</td>
              <td className="py-2 text-right">{money(data.month.dpsDeposit)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('shareDeposit')}</td>
              <td className="py-2 text-right">{money(data.today.shareDeposit)}</td>
              <td className="py-2 text-right">{money(data.month.shareDeposit)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('loanDisbursement')}</td>
              <td className="py-2 text-right">{money(data.today.loanDisbursed)}</td>
              <td className="py-2 text-right">{money(data.month.loanDisbursed)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('savingsWithdrawal')}</td>
              <td className="py-2 text-right">{money(data.today.withdrawal)}</td>
              <td className="py-2 text-right">{money(data.month.withdrawal)}</td>
            </tr>
            <tr>
              <td className="py-2 text-slate-600">{t('newMember')}</td>
              <td className="py-2 text-right">{num(data.today.newMembers)}</td>
              <td className="py-2 text-right">{num(data.month.newMembers)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Monthly Income vs Expense */}
      <section className="bg-white border border-slate-100 rounded-2xl p-4">
        <h2 className="text-sm font-bold text-slate-900 mb-3">{t('monthlyIncomeExpense')}</h2>
        <div className="space-y-2 text-sm tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-600">{t('income')}</span>
            <span className="font-bold text-[#087443]">{money(data.month.income)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">{t('expenses')}</span>
            <span className="font-bold text-rose-600">{money(data.month.expense)}</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex justify-between font-bold">
            <span className={netMonthly >= 0 ? 'text-[#087443]' : 'text-rose-600'}>
              {netMonthly >= 0 ? t('surplus') : t('deficit')}
            </span>
            <span className={netMonthly >= 0 ? 'text-[#087443]' : 'text-rose-600'}>
              {money(Math.abs(netMonthly))}
            </span>
          </div>
        </div>
      </section>

      {/* Last 7 Days Chart (matches screenshot 6) */}
      <section className="bg-white border border-slate-100 rounded-2xl p-4">
        <h2 className="text-sm font-bold text-slate-900 mb-3">{t('last7Days')}</h2>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.chart7Days} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                formatter={(value) => money(Number(value ?? 0))}
                contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
              />
              <Bar dataKey="deposit" name={lang === 'bn' ? 'জমা' : 'Deposit'} fill="#087443" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name={lang === 'bn' ? 'খরচ' : 'Expense'} fill="#dc2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Area-wise Overview (matches screenshot 6) */}
      <section className="bg-white border border-slate-100 rounded-2xl p-4">
        <h2 className="text-sm font-bold text-slate-900 mb-3">{t('areaOverview')}</h2>
        <div className="divide-y divide-slate-100">
          {data.areaStats.map((area) => (
            <div key={area.id} className="py-3 first:pt-0 last:pb-0">
              <p className="text-sm font-bold text-slate-800 mb-1.5">
                {lang === 'bn' ? area.name_bn : area.name_en} • {num(area.memberCount)} {lang === 'bn' ? 'জন' : 'members'}
              </p>
              <div className="space-y-1 text-xs text-slate-600 tabular-nums">
                <div className="flex justify-between">
                  <span>{lang === 'bn' ? 'সঞ্চয়ের জের' : 'Savings Balance'}</span>
                  <span className="font-semibold text-slate-900">{money(area.savingsBalance)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{lang === 'bn' ? 'মাঠে লোন' : 'Field Loan'}</span>
                  <span className="font-semibold text-slate-900">{money(area.loanBalance)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
