import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Wallet, Building2, Loader2 } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';

export function CashInHandPage() {
  const { lang, t, money, date } = useLanguage();

  const { data: coa = [], isLoading } = useQuery({
    queryKey: ['coa'],
    queryFn: () => somitiService.getChartOfAccounts(),
  });

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => somitiService.getDashboardSummary(),
  });

  const { data: cashTx = [] } = useQuery({
    queryKey: ['cash-tx', 'all'],
    queryFn: () => somitiService.getCashTransactions(),
  });

  const cash = Number(coa.find((a) => a.system_key === 'cash')?.balance ?? 0);
  const bank = Number(coa.find((a) => a.system_key === 'bank')?.balance ?? 0);

  if (isLoading) {
    return (
      <div className="py-14 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-[#087443] text-white rounded-2xl p-5">
          <div className="flex items-center gap-2 text-emerald-100 text-xs font-medium">
            <Wallet className="h-4 w-4" />
            {t('cashInHand')}
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">{money(cash)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
            <Building2 className="h-4 w-4 text-blue-600" />
            {lang === 'bn' ? 'ব্যাংক ব্যালেন্স' : 'Bank Balance'}
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">{money(bank)}</p>
        </div>
      </div>

      {summary && (
        <div className="bg-white border border-slate-100 rounded-2xl p-4 space-y-2 text-sm tabular-nums">
          <h3 className="font-bold text-slate-900">{t('todayAccounts')}</h3>
          <div className="flex justify-between">
            <span className="text-slate-600">{t('todayCollection')}</span>
            <span className="font-bold text-[#087443]">{money(summary.today.totalCollection)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">{t('income')}</span>
            <span className="font-bold text-[#087443]">{money(summary.today.income)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">{t('expenses')}</span>
            <span className="font-bold text-rose-600">{money(summary.today.expense)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">{t('savingsWithdrawal')}</span>
            <span className="font-bold text-rose-600">{money(summary.today.withdrawal)}</span>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm">
          {t('cashbook')}
        </div>
        <div className="divide-y divide-slate-100">
          {cashTx.slice(0, 30).map((tx) => (
            <div key={tx.id} className="px-4 py-3 flex justify-between text-xs tabular-nums">
              <div>
                <p className="font-bold text-slate-900">{tx.description}</p>
                <p className="text-slate-500">{date(tx.tx_date)} • {tx.voucher_no}</p>
              </div>
              <span className={`font-bold ${tx.tx_type === 'income' ? 'text-[#087443]' : 'text-rose-600'}`}>
                {tx.tx_type === 'income' ? '+' : '-'} {money(tx.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
