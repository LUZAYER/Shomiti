import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileBarChart2, Download, Printer } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { exportToCsv } from '@/lib/export/csv';

type ReportKey = 'savings' | 'loans' | 'collections' | 'dps' | 'trial_balance' | 'income_expense';

export function ReportsPage() {
  const { lang, t, money, date } = useLanguage();
  const [active, setActive] = useState<ReportKey>('savings');

  const { data: members = [] } = useQuery({ queryKey: ['members'], queryFn: () => somitiService.getMembers() });
  const { data: loans = [] } = useQuery({ queryKey: ['loans'], queryFn: () => somitiService.getLoans() });
  const { data: collections = [] } = useQuery({ queryKey: ['collections'], queryFn: () => somitiService.getCollections() });
  const { data: dps = [] } = useQuery({ queryKey: ['dps-accounts'], queryFn: () => somitiService.getDpsAccounts() });
  const { data: coa = [] } = useQuery({ queryKey: ['coa'], queryFn: () => somitiService.getChartOfAccounts() });
  const { data: cashTx = [] } = useQuery({ queryKey: ['cash-tx', 'all'], queryFn: () => somitiService.getCashTransactions() });

  const tabs: Array<{ key: ReportKey; label: string }> = [
    { key: 'savings', label: lang === 'bn' ? 'সদস্য সঞ্চয়' : 'Member Savings' },
    { key: 'collections', label: lang === 'bn' ? 'কালেকশন' : 'Collections' },
    { key: 'loans', label: lang === 'bn' ? 'লোন স্থিতি' : 'Loans' },
    { key: 'dps', label: 'DPS / FDR' },
    { key: 'income_expense', label: lang === 'bn' ? 'আয়-ব্যয়' : 'Income/Expense' },
    { key: 'trial_balance', label: lang === 'bn' ? 'ট্রায়াল ব্যালেন্স' : 'Trial Balance' },
  ];

  const handleExport = () => {
    if (active === 'savings') {
      exportToCsv('savings-report.csv', ['ID', 'Name', 'Savings', 'DPS', 'Share', 'Loan'], members.map((m) => [m.member_code, m.full_name, m.savings_balance, m.dps_balance, m.share_balance, m.loan_balance]));
    } else if (active === 'loans') {
      exportToCsv('loans-report.csv', ['Loan No', 'Member', 'Principal', 'Total Payable', 'Paid', 'Outstanding', 'Status'], loans.map((l) => [l.loan_no, l.sh_members?.full_name, l.principal_amount, l.total_payable, l.paid_total, l.outstanding_balance, l.status]));
    } else if (active === 'collections') {
      exportToCsv('collections-report.csv', ['Receipt', 'Date', 'Member', 'Type', 'Amount'], collections.map((c) => [c.receipt_no, c.collection_date, c.sh_members?.full_name, c.collection_type, c.amount]));
    } else if (active === 'dps') {
      exportToCsv('dps-report.csv', ['Account', 'Member', 'Type', 'Deposited', 'Maturity Date', 'Status'], dps.map((d) => [d.account_no, d.sh_members?.full_name, d.account_type, d.total_deposited, d.maturity_date, d.status]));
    } else if (active === 'trial_balance') {
      exportToCsv('trial-balance.csv', ['Code', 'Account', 'Type', 'Balance'], coa.map((a) => [a.code, a.name_en, a.account_type, a.balance]));
    } else {
      exportToCsv('income-expense.csv', ['Voucher', 'Date', 'Type', 'Description', 'Amount'], cashTx.map((t) => [t.voucher_no, t.tx_date, t.tx_type, t.description, t.amount]));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between no-print">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <FileBarChart2 className="h-5 w-5 text-[#087443]" />
          {t('reports')}
        </h2>
        <div className="flex gap-2">
          <button onClick={handleExport} className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1">
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button onClick={() => window.print()} className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1">
            <Printer className="h-3.5 w-3.5" /> {t('print')}
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-print">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActive(tab.key)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border ${
              active === tab.key
                ? 'bg-[#087443] text-white border-[#087443]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl overflow-x-auto">
        {active === 'savings' && (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-3 text-left">ID</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'নাম' : 'Name'}</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'সঞ্চয়' : 'Savings'}</th>
                <th className="p-3 text-right">{t('shares')}</th>
                <th className="p-3 text-right">DPS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="p-3 font-semibold">{m.member_code}</td>
                  <td className="p-3 font-bold">{m.full_name}</td>
                  <td className="p-3 text-right">{money(m.savings_balance, false)}</td>
                  <td className="p-3 text-right">{money(m.share_balance, false)}</td>
                  <td className="p-3 text-right">{money(m.dps_balance, false)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {active === 'loans' && (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-3 text-left">Loan</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'সদস্য' : 'Member'}</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'মূল' : 'Principal'}</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'বাকি' : 'Due'}</th>
                <th className="p-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loans.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 font-semibold">{l.loan_no}</td>
                  <td className="p-3 font-bold">{l.sh_members?.full_name}</td>
                  <td className="p-3 text-right">{money(l.principal_amount, false)}</td>
                  <td className="p-3 text-right font-bold text-amber-600">{money(l.outstanding_balance, false)}</td>
                  <td className="p-3 text-right uppercase text-[10px]">{l.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {active === 'collections' && (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-3 text-left">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'সদস্য' : 'Member'}</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'খাত' : 'Type'}</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'টাকা' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {collections.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">{date(c.collection_date)}</td>
                  <td className="p-3 font-bold">{c.sh_members?.full_name}</td>
                  <td className="p-3">{c.collection_type}</td>
                  <td className="p-3 text-right font-bold text-[#087443]">{money(c.amount, false)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {active === 'dps' && (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-3 text-left">Acc</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'সদস্য' : 'Member'}</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'জমা' : 'Deposited'}</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'মেয়াদ' : 'Maturity'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dps.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-semibold">{d.account_no}</td>
                  <td className="p-3 font-bold">{d.sh_members?.full_name}</td>
                  <td className="p-3 text-right">{money(d.total_deposited, false)}</td>
                  <td className="p-3 text-right">{date(d.maturity_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {active === 'income_expense' && (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-3 text-left">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'বিবরণ' : 'Description'}</th>
                <th className="p-3 text-left">Type</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'টাকা' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cashTx.map((tx) => (
                <tr key={tx.id}>
                  <td className="p-3">{date(tx.tx_date)}</td>
                  <td className="p-3 font-bold">{tx.description}</td>
                  <td className="p-3 uppercase text-[10px]">{tx.tx_type}</td>
                  <td className={`p-3 text-right font-bold ${tx.tx_type === 'income' ? 'text-[#087443]' : 'text-rose-600'}`}>
                    {money(tx.amount, false)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {active === 'trial_balance' && (
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="p-3 text-left">Code</th>
                <th className="p-3 text-left">{lang === 'bn' ? 'হিসাব' : 'Account'}</th>
                <th className="p-3 text-left">Type</th>
                <th className="p-3 text-right">{lang === 'bn' ? 'স্থিতি' : 'Balance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coa.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-semibold">{a.code}</td>
                  <td className="p-3 font-bold">{lang === 'bn' ? a.name_bn : a.name_en}</td>
                  <td className="p-3 uppercase text-[10px]">{a.account_type}</td>
                  <td className="p-3 text-right font-bold">{money(a.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
