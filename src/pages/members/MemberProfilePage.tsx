import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Loader2, Printer, Wallet } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';

export function MemberProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isStaff } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const { showToast } = useToast();

  const [openSavings, setOpenSavings] = useState(true);
  const [openShares, setOpenShares] = useState(false);
  const [openDps, setOpenDps] = useState(false);
  const [openLoans, setOpenLoans] = useState(true);

  const { data: member, isLoading } = useQuery({
    queryKey: ['member', id],
    queryFn: () => somitiService.getMemberById(id!),
    enabled: Boolean(id),
  });

  const { data: savingsTx = [] } = useQuery({
    queryKey: ['savings-tx', id],
    queryFn: () => somitiService.getSavingsTransactions(id),
    enabled: Boolean(id),
  });

  const { data: shareTx = [] } = useQuery({
    queryKey: ['share-tx', id],
    queryFn: () => somitiService.getShareTransactions(id),
    enabled: Boolean(id),
  });

  const { data: dpsAccounts = [] } = useQuery({
    queryKey: ['dps-accounts', id],
    queryFn: () => somitiService.getDpsAccounts(id),
    enabled: Boolean(id),
  });

  const { data: loans = [] } = useQuery({
    queryKey: ['loans', id],
    queryFn: () => somitiService.getLoans(id),
    enabled: Boolean(id),
  });

  const toggleStatus = async () => {
    if (!member) return;
    const next = member.status === 'active' ? 'inactive' : 'active';
    await somitiService.updateMemberStatus(member.id, next);
    await queryClient.invalidateQueries({ queryKey: ['member', id] });
    showToast(lang === 'bn' ? 'স্ট্যাটাস আপডেট হয়েছে' : 'Status updated');
  };

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-500">
        {t('noData')}
      </div>
    );
  }

  // Matches Screenshots 9 & 10 cleanly!
  return (
    <div className="space-y-3.5 max-w-2xl mx-auto">
      {/* Member Identity Card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">{member.full_name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{member.phone}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#087443] text-[11px] font-semibold border border-emerald-200">
            {lang === 'bn' ? 'হিসাব নং' : 'ID'}: {member.member_code}
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-y-1.5 text-xs">
          <span className="text-slate-500">{t('memberId')}</span>
          <span className="text-right font-semibold text-slate-800">{member.member_code}</span>
          <span className="text-slate-500">{lang === 'bn' ? 'ভর্তি' : 'Joined'}</span>
          <span className="text-right font-semibold text-slate-800">{date(member.joining_date)}</span>
          <span className="text-slate-500">{lang === 'bn' ? 'এলাকা' : 'Area'}</span>
          <span className="text-right font-semibold text-slate-800">
            {lang === 'bn' ? member.sh_branches?.name_bn || '-' : member.sh_branches?.name_en || '-'}
          </span>
          <span className="text-slate-500">{lang === 'bn' ? 'অবস্থা' : 'Status'}</span>
          <span className="text-right font-semibold text-[#087443] uppercase">{member.status}</span>
        </div>

        <div className="flex gap-2 mt-3 no-print">
          {isStaff && (
            <button
              onClick={() => navigate(`/collections?member=${member.id}`)}
              className="flex-1 h-9 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Wallet className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'আদায় নিন' : 'Collect'}
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" />
            {t('print')}
          </button>
          {isStaff && (
            <button
              onClick={toggleStatus}
              className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
            >
              {member.status === 'active'
                ? lang === 'bn' ? 'নিষ্ক্রিয়' : 'Deactivate'
                : lang === 'bn' ? 'সক্রিয়' : 'Activate'}
            </button>
          )}
        </div>
      </div>

      {/* Savings Summary Card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4">
        <h3 className="text-sm font-bold text-slate-900 mb-2.5">{lang === 'bn' ? 'সঞ্চয়' : 'Savings'}</h3>
        <div className="space-y-1.5 text-sm tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-600">{lang === 'bn' ? 'সাধারণ সঞ্চয়' : 'General Savings'}</span>
            <span className="font-bold text-slate-900">{money(member.savings_balance)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">{t('shares')}</span>
            <span className="font-bold text-slate-900">
              {num(member.share_count)} • {money(member.share_balance)}
            </span>
          </div>
        </div>
      </div>

      {/* Expandable: General Savings Transactions */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <button
          onClick={() => setOpenSavings((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? 'সাধারণ সঞ্চয়ের লেনদেন' : 'Savings Ledger'}
            </p>
            <p className="text-[11px] text-slate-500">
              {num(savingsTx.length)} {lang === 'bn' ? 'টি লেনদেন' : 'transactions'}
            </p>
          </div>
          {openSavings ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
        </button>
        {openSavings && (
          <div className="border-t border-slate-100 divide-y divide-slate-50">
            {savingsTx.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">{t('noData')}</p>
            ) : (
              savingsTx.map((tx) => (
                <div key={tx.id} className="px-4 py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{date(tx.tx_date)}</p>
                    <p className="text-slate-500">{tx.description || tx.tx_type}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className={`font-bold ${tx.tx_type === 'withdrawal' ? 'text-rose-600' : 'text-[#087443]'}`}>
                      {tx.tx_type === 'withdrawal' ? '-' : '+'} {money(tx.amount)}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {lang === 'bn' ? 'জের' : 'Bal'} {money(tx.balance_after)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Expandable: Shares */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <button
          onClick={() => setOpenShares((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">
              {lang === 'bn' ? 'শেয়ারের লেনদেন' : 'Share Transactions'}
            </p>
            <p className="text-[11px] text-slate-500">
              {num(shareTx.length)} {lang === 'bn' ? 'টি লেনদেন' : 'transactions'}
            </p>
          </div>
          {openShares ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
        </button>
        {openShares && (
          <div className="border-t border-slate-100 divide-y divide-slate-50">
            {shareTx.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">{t('noData')}</p>
            ) : (
              shareTx.map((tx) => (
                <div key={tx.id} className="px-4 py-3 flex justify-between text-xs tabular-nums">
                  <div>
                    <p className="font-bold text-slate-800">{date(tx.tx_date)}</p>
                    <p className="text-slate-500">{num(tx.share_count)} shares</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#087443]">{money(tx.total_amount)}</p>
                    <p className="text-[10px] text-slate-500">{money(tx.balance_after)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Expandable: DPS */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <button
          onClick={() => setOpenDps((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">{t('dpsFdr')}</p>
            <p className="text-[11px] text-slate-500">{num(dpsAccounts.length)} {lang === 'bn' ? 'টি হিসাব' : 'accounts'}</p>
          </div>
          {openDps ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
        </button>
        {openDps && (
          <div className="border-t border-slate-100 p-4 space-y-2.5 text-xs">
            {dpsAccounts.length === 0 ? (
              <p className="text-slate-500 text-center">{t('noData')}</p>
            ) : (
              dpsAccounts.map((acc) => (
                <div key={acc.id} className="p-3 rounded-xl bg-slate-50 space-y-1 tabular-nums">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{acc.account_no} ({acc.account_type.toUpperCase()})</span>
                    <span>{money(acc.total_deposited)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>{lang === 'bn' ? 'মাসিক কিস্তি' : 'Monthly'}: {money(acc.monthly_amount)}</span>
                    <span>{lang === 'bn' ? 'মেয়াদ' : 'Maturity'}: {date(acc.maturity_date)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Expandable: Loans */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <button
          onClick={() => setOpenLoans((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-sm font-bold text-slate-900">{t('loans')}</p>
            <p className="text-[11px] text-slate-500">{num(loans.length)} {lang === 'bn' ? 'টি লোন' : 'loans'}</p>
          </div>
          {openLoans ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
        </button>
        {openLoans && (
          <div className="border-t border-slate-100 p-4 space-y-2.5 text-xs">
            {loans.length === 0 ? (
              <p className="text-slate-500 text-center">{t('noData')}</p>
            ) : (
              loans.map((loan) => (
                <div key={loan.id} className="p-3 rounded-xl bg-slate-50 space-y-1 tabular-nums">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{loan.loan_no}</span>
                    <span className="uppercase text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-[#087443]">
                      {loan.status}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{lang === 'bn' ? 'মূল লোন' : 'Principal'}</span>
                    <span>{money(loan.principal_amount)} • {date(loan.disbursed_date || loan.application_date)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{lang === 'bn' ? 'কিস্তি' : 'Installment'}</span>
                    <span>{money(loan.installment_amount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-amber-700">
                    <span>{lang === 'bn' ? 'লোন স্থিতি' : 'Outstanding'}</span>
                    <span>{money(loan.outstanding_balance)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
