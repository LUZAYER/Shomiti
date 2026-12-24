import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Printer, Download } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { exportToCsv } from '@/lib/export/csv';

export function CollectionSheetPage() {
  const { lang, t, money } = useLanguage();
  const [branchId, setBranchId] = useState('all');

  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: () => somitiService.getBranches(),
  });
  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });

  const filtered = members.filter((m) => branchId === 'all' || m.branch_id === branchId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-[#087443]" />
          {t('collectionSheet')}
        </h2>
        <div className="flex gap-2">
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs">
            <option value="all">{lang === 'bn' ? 'সকল এলাকা' : 'All Areas'}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{lang === 'bn' ? b.name_bn : b.name_en}</option>
            ))}
          </select>
          <button
            onClick={() =>
              exportToCsv(
                'collection-sheet.csv',
                ['ID', 'Name', 'Phone', 'Savings', 'Loan Balance', 'Collected Today'],
                filtered.map((m) => [m.member_code, m.full_name, m.phone, m.savings_balance, m.loan_balance, ''])
              )
            }
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button onClick={() => window.print()} className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1">
            <Printer className="h-3.5 w-3.5" /> {t('print')}
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="text-left p-3">ID</th>
              <th className="text-left p-3">{lang === 'bn' ? 'সদস্য' : 'Member'}</th>
              <th className="text-right p-3">{lang === 'bn' ? 'সঞ্চয়' : 'Savings'}</th>
              <th className="text-right p-3">{lang === 'bn' ? 'লোন স্থিতি' : 'Loan'}</th>
              <th className="text-right p-3">{lang === 'bn' ? 'আজকের আদায়' : 'Today'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {filtered.map((m) => (
              <tr key={m.id}>
                <td className="p-3 font-semibold">{m.member_code}</td>
                <td className="p-3">
                  <p className="font-bold text-slate-900">{m.full_name}</p>
                  <p className="text-[10px] text-slate-500">{m.phone}</p>
                </td>
                <td className="p-3 text-right">{money(m.savings_balance, false)}</td>
                <td className="p-3 text-right">{money(m.loan_balance, false)}</td>
                <td className="p-3 text-right">
                  <span className="inline-block w-16 h-6 border-b border-dashed border-slate-400" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
