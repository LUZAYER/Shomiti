import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Loader2, Printer } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Loan } from '@/types/database';

function LoanAccordionSection({ loan, index }: { loan: Loan; index: number }) {
  const { lang, money, num, date } = useLanguage();
  const [open, setOpen] = useState(false);

  const { data: repayments = [] } = useQuery({
    queryKey: ['loan-repayments', loan.id],
    queryFn: () => somitiService.getLoanRepayments(loan.id),
    enabled: open,
  });

  const freqLabel =
    loan.installment_frequency === 'daily'
      ? lang === 'bn' ? 'দৈনিক লোন' : 'Daily Loan'
      : loan.installment_frequency === 'weekly'
        ? lang === 'bn' ? 'সাপ্তাহিক লোন' : 'Weekly Loan'
        : lang === 'bn' ? 'মাসিক লোন' : 'Monthly Loan';

  const title = `${lang === 'bn' ? 'লোন' : 'Loan'} ${num(index + 1)} · ${freqLabel}`;

  return (
    <>
      <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-4 space-y-2.5 tabular-nums">
        <h3 className="text-[15px] font-bold text-slate-900">{title}</h3>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">{lang === 'bn' ? 'লোন' : 'Loan'}</span>
            <span className="font-bold text-slate-900 text-right">
              {money(loan.principal_amount)} · {date(loan.disbursed_date || loan.application_date)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'bn' ? 'কিস্তি' : 'Installment'}</span>
            <span className="font-bold text-slate-900">{money(loan.installment_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'bn' ? 'লোন স্থিতি' : 'Loan Balance'}</span>
            <span className="font-bold text-slate-900">{money(loan.outstanding_balance)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'bn' ? 'অবস্থা' : 'Status'}</span>
            <span className="font-semibold text-[#087443] uppercase text-xs">{loan.status}</span>
          </div>
        </div>
      </div>

      <div className="bg-white/90 border border-slate-200/70 rounded-2xl overflow-hidden">
        <button
          onClick={() => setOpen((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <div>
            <p className="text-[15px] font-bold text-slate-900">
              {lang === 'bn' ? `লোন ${num(index + 1)} — কিস্তির হিসাব` : `Loan ${index + 1} — Repayments`}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {num(repayments.length)} {lang === 'bn' ? 'টি লেনদেন' : 'transactions'}
            </p>
          </div>
          {open ? (
            <ChevronUp className="h-5 w-5 text-slate-600" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-600" />
          )}
        </button>
        {open && (
          <div className="border-t border-slate-100 divide-y divide-slate-100">
            {repayments.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">
                {lang === 'bn' ? 'কোনো কিস্তি জমা হয়নি' : 'No repayments yet'}
              </p>
            ) : (
              repayments.map((rp) => (
                <div key={rp.id} className="px-4 py-3 flex items-center justify-between text-sm tabular-nums">
                  <div>
                    <p className="font-bold text-slate-900">{date(rp.payment_date)}</p>
                    <p className="text-xs text-slate-500">{rp.receipt_no}</p>
                  </div>
                  <p className="font-bold text-[#087443]">+ {money(rp.amount)}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );
}

export function PassbookPage() {
  const { user, isStaff } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const [selectedId, setSelectedId] = useState('');
  const [openSavings, setOpenSavings] = useState(true);
  const [openShares, setOpenShares] = useState(false);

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

  const { data: shareTx = [] } = useQuery({
    queryKey: ['share-tx', activeMember?.id],
    queryFn: () => somitiService.getShareTransactions(activeMember!.id),
    enabled: Boolean(activeMember?.id),
  });

  const { data: loans = [] } = useQuery({
    queryKey: ['loans', activeMember?.id],
    queryFn: () => somitiService.getLoans(activeMember!.id),
    enabled: Boolean(activeMember?.id),
  });

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
      </div>
    );
  }

  return (
    <div className="space-y-3.5 max-w-lg mx-auto">
      {isStaff && members.length > 0 && (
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
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200/70">
          {t('noData')}
        </div>
      ) : (
        <>
          {/* Card 1: Member Identity (matches screenshot 1) */}
          <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-[17px] font-bold text-slate-900">{activeMember.full_name}</h2>
              <span className="px-3.5 py-1.5 rounded-xl bg-[#f5faf6] border border-slate-300/80 text-xs font-semibold text-slate-700 shrink-0">
                {lang === 'bn' ? 'হিসাব ১' : 'Account 1'}
              </span>
            </div>
            <div className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{t('memberId')}</span>
                <span className="font-bold text-slate-900">{activeMember.member_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'bn' ? 'ভর্তি' : 'Joined'}</span>
                <span className="font-bold text-slate-900">{date(activeMember.joining_date)}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Savings Summary (matches screenshot 1) */}
          <div className="bg-white/90 border border-slate-200/70 rounded-2xl p-4 space-y-2.5 tabular-nums">
            <h3 className="text-[15px] font-bold text-slate-900">{lang === 'bn' ? 'সঞ্চয়' : 'Savings'}</h3>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'bn' ? 'সাধারণ সঞ্চয়' : 'General Savings'}</span>
                <span className="font-bold text-slate-900">{money(activeMember.savings_balance)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t('shares')}</span>
                <span className="font-bold text-slate-900">
                  {num(activeMember.share_count)} · {money(activeMember.share_balance)}
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Expandable Savings Transactions (matches screenshot 1) */}
          <div className="bg-white/90 border border-slate-200/70 rounded-2xl overflow-hidden">
            <button
              onClick={() => setOpenSavings((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left"
            >
              <div>
                <p className="text-[15px] font-bold text-slate-900">
                  {lang === 'bn' ? 'সাধারণ সঞ্চয়ের লেনদেন' : 'General Savings Transactions'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {num(savingsTx.length)} {lang === 'bn' ? 'টি লেনদেন' : 'transactions'}
                </p>
              </div>
              {openSavings ? (
                <ChevronUp className="h-5 w-5 text-slate-600" />
              ) : (
                <ChevronDown className="h-5 w-5 text-slate-600" />
              )}
            </button>
            {openSavings && (
              <div className="border-t border-slate-100 divide-y divide-slate-100">
                {savingsTx.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    {lang === 'bn' ? 'কোনো লেনদেন নেই' : 'No transactions yet'}
                  </p>
                ) : (
                  savingsTx.map((tx) => (
                    <div key={tx.id} className="px-4 py-3.5 flex items-center justify-between text-sm tabular-nums">
                      <div>
                        <p className="font-bold text-slate-900">{date(tx.tx_date)}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {tx.tx_type === 'withdrawal'
                            ? lang === 'bn' ? 'উত্তোলন' : 'Withdraw'
                            : lang === 'bn' ? 'জমা' : 'Deposit'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold ${tx.tx_type === 'withdrawal' ? 'text-rose-600' : 'text-[#087443]'}`}>
                          {tx.tx_type === 'withdrawal' ? '- ' : '+ '}
                          {money(tx.amount)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {lang === 'bn' ? 'জের' : 'Bal'} {money(tx.balance_after)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Card 4: Expandable Share Transactions (matches screenshot 2) */}
          <div className="bg-white/90 border border-slate-200/70 rounded-2xl overflow-hidden">
            <button
              onClick={() => setOpenShares((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left"
            >
              <div>
                <p className="text-[15px] font-bold text-slate-900">
                  {lang === 'bn' ? 'শেয়ারের লেনদেন' : 'Share Transactions'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {num(shareTx.length)} {lang === 'bn' ? 'টি লেনদেন' : 'transactions'}
                </p>
              </div>
              {openShares ? (
                <ChevronUp className="h-5 w-5 text-slate-600" />
              ) : (
                <ChevronDown className="h-5 w-5 text-slate-600" />
              )}
            </button>
            {openShares && (
              <div className="border-t border-slate-100 divide-y divide-slate-100">
                {shareTx.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    {lang === 'bn' ? 'কোনো লেনদেন নেই' : 'No transactions yet'}
                  </p>
                ) : (
                  shareTx.map((tx) => (
                    <div key={tx.id} className="px-4 py-3.5 flex items-center justify-between text-sm tabular-nums">
                      <div>
                        <p className="font-bold text-slate-900">{date(tx.tx_date)}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{num(tx.share_count)} shares</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#087443]">+ {money(tx.total_amount)}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {lang === 'bn' ? 'জের' : 'Bal'} {money(tx.balance_after)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Individual Loan Accounts + Repayment Accordions */}
          {loans.map((loan, idx) => (
            <LoanAccordionSection key={loan.id} loan={loan} index={idx} />
          ))}
        </>
      )}
    </div>
  );
}
