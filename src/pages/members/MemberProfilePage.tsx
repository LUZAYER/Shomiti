import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Loader2, Printer, Wallet, Trash2, Check, X, ShieldCheck, Eye, KeyRound } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';

export function MemberProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isStaff, isAdmin } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const { showToast } = useToast();

  const [openSavings, setOpenSavings] = useState(true);
  const [openShares, setOpenShares] = useState(false);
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

  const { data: loans = [] } = useQuery({
    queryKey: ['loans', id],
    queryFn: () => somitiService.getLoans(id),
    enabled: Boolean(id),
  });

  const { data: linkedRole } = useQuery({
    queryKey: ['member-role', member?.user_id],
    queryFn: () => somitiService.getMemberUserRole(member!.user_id!),
    enabled: Boolean(isAdmin && member?.user_id),
  });

  const isMemberAdmin = linkedRole === 'admin' || linkedRole === 'super_admin';
  const isMemberViewer = linkedRole === 'viewer';

  const handleResetPassword = async () => {
    if (!member || !member.user_id) return;
    const nextPass = window.prompt(
      lang === 'bn'
        ? `"${member.full_name}" এর জন্য নতুন পাসওয়ার্ড লিখুন (ন্যূনতম ৬ অক্ষর):`
        : `Enter a new password for "${member.full_name}" (min 6 chars):`
    );
    if (!nextPass) return;
    if (nextPass.length < 6) {
      showToast(lang === 'bn' ? 'পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে' : 'Password must be at least 6 characters', 'error');
      return;
    }
    try {
      await somitiService.adminResetMemberPassword(member.id, nextPass);
      showToast(lang === 'bn' ? 'নতুন পাসওয়ার্ড সেট হয়েছে' : 'Password reset successfully');
    } catch (err: any) {
      showToast(err?.message || 'Reset failed', 'error');
    }
  };

  const handleSetRole = async (nextRole: 'admin' | 'viewer' | 'member') => {
    if (!member || !member.user_id || linkedRole === nextRole) return;
    const labels: Record<string, string> = {
      admin: lang === 'bn' ? 'পূর্ণ অ্যাডমিন (Full Admin)' : 'Full Admin',
      viewer: lang === 'bn' ? 'প্রিভিউ অ্যাডমিন (শুধু দেখার অনুমতি)' : 'Preview Admin (Read-Only)',
      member: lang === 'bn' ? 'সাধারণ সদস্য (Member)' : 'Member',
    };
    const ok = window.confirm(
      lang === 'bn'
        ? `"${member.full_name}" এর ভূমিকা "${labels[nextRole]}" হিসেবে নির্ধারণ করতে চান?`
        : `Set "${member.full_name}" role to ${labels[nextRole]}?`
    );
    if (!ok) return;
    try {
      await somitiService.setMemberRole(member.id, nextRole);
      await queryClient.invalidateQueries({ queryKey: ['member-role', member.user_id] });
      showToast(lang === 'bn' ? `ভূমিকা আপডেট: ${labels[nextRole]}` : `Role updated: ${labels[nextRole]}`);
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  const toggleStatus = async () => {
    if (!member) return;
    const next = member.status === 'active' ? 'inactive' : 'active';
    await somitiService.updateMemberStatus(member.id, next);
    await queryClient.invalidateQueries({ queryKey: ['member', id] });
    showToast(lang === 'bn' ? 'স্ট্যাটাস আপডেট হয়েছে' : 'Status updated');
  };

  const handleReview = async (decision: 'approve' | 'decline') => {
    if (!member) return;
    try {
      await somitiService.reviewMemberRegistration(member.id, decision);
      await queryClient.invalidateQueries();
      showToast(
        decision === 'approve'
          ? lang === 'bn' ? 'সদস্য অনুমোদিত হয়েছে' : 'Member approved'
          : lang === 'bn' ? 'নিবন্ধন প্রত্যাখ্যান হয়েছে' : 'Registration declined'
      );
      if (decision === 'decline') navigate('/members');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  const handleDelete = async () => {
    if (!member) return;
    const ok = window.confirm(
      lang === 'bn'
        ? `আপনি কি নিশ্চিতভাবে "${member.full_name}" কে স্থায়ীভাবে মুছে ফেলতে চান?`
        : `Permanently delete "${member.full_name}"?`
    );
    if (!ok) return;
    try {
      await somitiService.deleteMember(member.id);
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'সদস্য মুছে ফেলা হয়েছে' : 'Member deleted');
      navigate('/members');
    } catch (err: any) {
      showToast(err?.message || 'Delete failed', 'error');
    }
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
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900">{member.full_name}</h2>
              {isMemberAdmin && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                  {lang === 'bn' ? 'অ্যাডমিন' : 'ADMIN'}
                </span>
              )}
              {isMemberViewer && (
                <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                  {lang === 'bn' ? 'প্রিভিউ (শুধু দেখা)' : 'PREVIEW (READ-ONLY)'}
                </span>
              )}
            </div>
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
          <span className="text-slate-500">{lang === 'bn' ? 'অবস্থা' : 'Status'}</span>
          <span className="text-right font-semibold text-[#087443] uppercase">{member.status}</span>
        </div>

        {isAdmin && member.status === 'pending' && (
          <div className="flex gap-2 mt-3 no-print">
            <button
              onClick={() => handleReview('approve')}
              className="flex-1 h-9 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Check className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'অনুমোদন করুন' : 'Approve'}
            </button>
            <button
              onClick={() => handleReview('decline')}
              className="flex-1 h-9 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold flex items-center justify-center gap-1"
            >
              <X className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'প্রত্যাখ্যান' : 'Decline'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-3 no-print">
          {isStaff && member.status !== 'pending' && (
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
          {isStaff && member.status !== 'pending' && (
            <button
              onClick={toggleStatus}
              className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
            >
              {member.status === 'active'
                ? lang === 'bn' ? 'নিষ্ক্রিয়' : 'Deactivate'
                : lang === 'bn' ? 'সক্রিয়' : 'Activate'}
            </button>
          )}
          {isAdmin && member.user_id && (
            <button
              onClick={handleResetPassword}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'পাসওয়ার্ড বদল' : 'Reset Password'}
            </button>
          )}
          {isAdmin && (
            <button
              onClick={handleDelete}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold flex items-center gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'মুছুন' : 'Delete'}
            </button>
          )}
        </div>

        {/* Admin Role Control (Member / Read-Only Preview / Full Admin) */}
        {isAdmin && member.user_id && member.status === 'active' && linkedRole !== 'super_admin' && (
          <div className="mt-3 pt-3 border-t border-slate-100 no-print">
            <p className="text-[11px] font-semibold text-slate-500 mb-2">
              {lang === 'bn' ? 'অ্যাক্সেস / ভূমিকা পরিবর্তন করুন' : 'Access / Role Control'}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => handleSetRole('member')}
                className={`h-9 rounded-xl text-[11px] font-semibold border transition-colors ${
                  linkedRole === 'member'
                    ? 'bg-emerald-50 border-[#087443] text-[#087443]'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                {lang === 'bn' ? 'সদস্য' : 'Member'}
              </button>
              <button
                onClick={() => handleSetRole('viewer')}
                className={`h-9 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1 transition-colors ${
                  isMemberViewer
                    ? 'bg-sky-50 border-sky-600 text-sky-700'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'প্রিভিউ' : 'Preview'}
              </button>
              <button
                onClick={() => handleSetRole('admin')}
                className={`h-9 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1 transition-colors ${
                  isMemberAdmin
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'অ্যাডমিন' : 'Admin'}
              </button>
            </div>
          </div>
        )}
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
