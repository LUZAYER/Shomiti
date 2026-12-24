import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, Loader2, RotateCcw } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function AccountingPage() {
  const { isAdmin } = useAuth();
  const { lang, t, money, date } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: coa = [], isLoading: coaLoading } = useQuery({
    queryKey: ['coa'],
    queryFn: () => somitiService.getChartOfAccounts(),
  });

  const { data: entries = [], isLoading: jeLoading } = useQuery({
    queryKey: ['journal-entries'],
    queryFn: () => somitiService.getJournalEntries(),
  });

  const handleReverse = async (id: string) => {
    const reason = window.prompt(lang === 'bn' ? 'রিভার্সালের কারণ:' : 'Reason for reversal:');
    if (!reason) return;
    try {
      await somitiService.reverseJournalEntry(id, reason);
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'রিভার্সাল এন্ট্রি তৈরি হয়েছে' : 'Reversal entry posted');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
        <Calculator className="h-5 w-5 text-[#087443]" />
        {t('accounting')}
      </h2>

      {/* Chart of Accounts */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-900">
          {lang === 'bn' ? 'হিসাব তালিকা (Chart of Accounts)' : 'Chart of Accounts'}
        </div>
        {coaLoading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs tabular-nums">
            {coa.map((acc) => (
              <div key={acc.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">
                    {acc.code} — {lang === 'bn' ? acc.name_bn : acc.name_en}
                  </p>
                  <p className="text-slate-500 uppercase text-[10px]">{acc.account_type}</p>
                </div>
                <span className="font-bold text-slate-900">{money(acc.balance)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Immutable Journal Entries */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-900">
          {lang === 'bn' ? 'জার্নাল এন্ট্রি (ডাবল এন্ট্রি)' : 'Journal Entries (Double-Entry)'}
        </div>
        {jeLoading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
          </div>
        ) : entries.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">{t('noData')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {entries.map((je) => (
              <div key={je.id} className="px-4 py-3 flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">
                    {je.entry_no} • {je.description}
                  </p>
                  <p className="text-slate-500">
                    {date(je.entry_date)} • {je.reference_type}
                    {je.is_reversed && (
                      <span className="ml-2 text-rose-600 font-bold">REVERSED</span>
                    )}
                  </p>
                </div>
                <div className="text-right tabular-nums shrink-0 flex items-center gap-2">
                  <div>
                    <p className="font-bold text-[#087443]">Dr {money(je.total_debit, false)}</p>
                    <p className="text-[10px] text-slate-500">Cr {money(je.total_credit, false)}</p>
                  </div>
                  {isAdmin && !je.is_reversed && je.reference_type !== 'reversal' && (
                    <button
                      onClick={() => handleReverse(je.id)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                      title="Reverse entry"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
