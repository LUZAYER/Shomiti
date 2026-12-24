import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Loader2, Printer } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';

export function PassbookPage() {
  const { user, isStaff } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const [selectedId, setSelectedId] = useState('');
  const [openSavings, setOpenSavings] = useState(true);
  const [openLoans, setOpenLoans] = useState(true);
  const [openDps, setOpenDps] = useState(false);

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });

  const activeMember = isStaff
    ? members.find((m) => m.id === selectedId) || members[0]
    : members.find((m) => m.user_id === user?.id) || members[0];

  const { data: savingsTx = [] } = useQuery({
    queryKey: ['savings-tx', activeMember?.id],
    queryFn: () => somitiService.getSavingsTransactions(activeMember!.id),
    enabled: Boolean(activeMember?.id),
  });

  const { data: loans = [] } = useQuery({
    queryKey: ['loans', activeMember?.id],
    queryFn: () => somitiService.getLoans(activeMember!.id),
    enabled: Boolean(activeMember?.id),
  });

  const { data: dpsAccounts = [] } = useQuery({
    queryKey: ['dps-accounts', activeMember?.id],
    queryFn: () => somitiService.getDpsAccounts(activeMember!.id),
    enabled: Boolean(activeMember?.id),
  });

  if (isLoading) {
    return (
      <div className="py-14 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
      </div>
    );
  }

  return (
    <div className="space-y-3.5 max-w-2xl mx-auto">
      {isStaff && (
        <div className="flex gap-2 no-print">
          <select
            value={activeMember?.id || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="flex-1 h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.member_code} — {m.full_name}
              </option>
            ))}
          </select>
          <button
            onClick={() => window.print()}
            className="h-11 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="h-4 w-4" />
          </button>
        </div>
      )}

      {!activeMember ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">{t('noData')}</div>
      ) : (
        <>
          <div className="bg-white border border-slate-100 rounded-2xl p-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">{activeMember.full_name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{t('memberId')}: {activeMember.member_code}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                {lang === 'bn' ? 'হিসাব ১' : 'Account 1'}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs text-slate-600">
              <span>{lang === 'bn' ? 'ভর্তি' : 'Joined'}</span>
              <span className="font-semibold text-slate-900">{date(activeMember.joining_date)}</span>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-4 space-y-2 text-sm tabular-nums">
            <h3 className="font-bold text-slate-900">{lang === 'bn' ? 'সঞ্চয়' : 'Savings'}</h3>
            <div className="flex justify-between">
              <span className="text-slate-600">{lang === 'bn' ? 'সাধারণ সঞ্চয়' : 'General Savings'}</span>
              <span className="font-bold">{money(activeMember.savings_balance)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">{t('shares')}</span>
              <span className="font-bold">
                {num(activeMember.share_count)} • {money(activeMember.share_balance)}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
            <button onClick={() => setOpenSavings((v) => !v)} className="w-full px-4 py-3.5 flex justify-between items-center">
              <div className="text-left">
                <p className="text-sm font-bold text-slate-900">{lang === 'bn' ? 'সাধারণ সঞ্চয়ের লেনদেন' : 'Savings Transactions'}</p>
                <p className="text-[11px] text-slate-500">{num(savingsTx.length)} {lang === 'bn' ? 'টি লেনদেন' : 'entries'}</p>
              </div>
              {openSavings ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {openSavings && (
              <div className="border-t border-slate-100 divide-y divide-slate-50">
                {savingsTx.map((tx) => (
                  <div key={tx.id} className="px-4 py-3 flex justify-between text-xs tabular-nums">
                    <div>
                      <p className="font-bold text-slate-800">{date(tx.tx_date)}</p>
                      <p className="text-slate-500">{tx.tx_type === 'deposit' ? (lang === 'bn' ? 'জমা' : 'Deposit') : (lang === 'bn' ? 'উত্তোলন' : 'Withdraw')}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${tx.tx_type === 'deposit' ? 'text-[#087443]' : 'text-rose-600'}`}>
                        {tx.tx_type === 'deposit' ? '+' : '-'} {money(tx.amount)}
                      </p>
                      <p className="text-[10px] text-slate-500">{lang === 'bn' ? 'জের' : 'Bal'} {money(tx.balance_after)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
            <button onClick={() => setOpenDps((v) => !v)} className="w-full px-4 py-3.5 flex justify-between items-center">
              <div className="text-left">
                <p className="text-sm font-bold text-slate-900">{t('dpsFdr')}</p>
                <p className="text-[11px] text-slate-500">{num(dpsAccounts.length)} {lang === 'bn' ? 'টি হিসাব' : 'accounts'}</p>
              </div>
              {openDps ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {openDps && (
              <div className="border-t border-slate-100 p-4 space-y-2 text-xs tabular-nums">
                {dpsAccounts.map((d) => (
                  <div key={d.id} className="bg-slate-50 rounded-xl p-3 space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{d.account_no}</span>
                      <span>{money(d.total_deposited)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>{lang === 'bn' ? 'মাসিক কিস্তি' : 'Monthly'}: {money(d.monthly_amount)}</span>
                      <span>{lang === 'bn' ? 'মেয়াদোত্তীর্ণ' : 'Maturity'}: {date(d.maturity_date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
            <button onClick={() => setOpenLoans((v) => !v)} className="w-full px-4 py-3.5 flex justify-between items-center">
              <div className="text-left">
                <p className="text-sm font-bold text-slate-900">{t('loans')}</p>
                <p className="text-[11px] text-slate-500">{num(loans.length)} {lang === 'bn' ? 'টি লোন' : 'loans'}</p>
              </div>
              {openLoans ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {openLoans && (
              <div className="border-t border-slate-100 p-4 space-y-2 text-xs tabular-nums">
                {loans.map((l) => (
                  <div key={l.id} className="bg-slate-50 rounded-xl p-3 space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{l.loan_no}</span>
                      <span>{money(l.principal_amount)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>{lang === 'bn' ? 'কিস্তি' : 'Installment'}</span>
                      <span>{money(l.installment_amount)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-amber-700">
                      <span>{lang === 'bn' ? 'লোন স্থিতি' : 'Outstanding'}</span>
                      <span>{money(l.outstanding_balance)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
