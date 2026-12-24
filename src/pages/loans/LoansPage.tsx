import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, HandCoins, Loader2, Plus, X } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { calculateLoan } from '@/lib/calculations/finance';
import type { Loan } from '@/types/database';

export function LoansPage() {
  const { org, isAdmin, isStaff } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    member_id: '',
    loan_type: 'general' as Loan['loan_type'],
    principal_amount: '50000',
    interest_rate: '12',
    interest_method: 'flat' as Loan['interest_method'],
    duration_months: '12',
    installment_frequency: 'monthly' as Loan['installment_frequency'],
    guarantor_name: '',
    guarantor_phone: '',
    purpose: '',
  });

  const { data: loans = [], isLoading } = useQuery({
    queryKey: ['loans'],
    queryFn: () => somitiService.getLoans(),
  });

  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });

  const preview = calculateLoan({
    principal: Number(form.principal_amount) || 0,
    annualInterestRate: Number(form.interest_rate) || 0,
    durationMonths: Math.max(1, Number(form.duration_months) || 1),
    method: form.interest_method,
    frequency: form.installment_frequency,
  });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !form.member_id) return;
    setSubmitting(true);
    try {
      await somitiService.applyLoan(org.id, {
        member_id: form.member_id,
        loan_type: form.loan_type,
        principal_amount: Number(form.principal_amount),
        interest_rate: Number(form.interest_rate),
        interest_method: form.interest_method,
        duration_months: Number(form.duration_months),
        installment_frequency: form.installment_frequency,
        guarantor_name: form.guarantor_name,
        guarantor_phone: form.guarantor_phone,
        purpose: form.purpose,
      });
      await queryClient.invalidateQueries();
      setShowForm(false);
      showToast(lang === 'bn' ? 'লোন আবেদন জমা হয়েছে' : 'Loan application submitted');
    } catch (err: any) {
      showToast(err?.message || 'Loan application failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (loanId: string) => {
    try {
      await somitiService.approveAndDisburseLoan(loanId, 'cash');
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'লোন অনুমোদন ও বিতরণ সম্পন্ন হয়েছে' : 'Loan approved & disbursed');
    } catch (err: any) {
      showToast(err?.message || 'Approval failed', 'error');
    }
  };

  const handleReject = async (loanId: string) => {
    try {
      await somitiService.rejectLoan(loanId);
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'লোন আবেদন বাতিল হয়েছে' : 'Loan rejected');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  const activeLoans = loans.filter((l) => l.status === 'disbursed');
  const pendingLoans = loans.filter((l) => l.status === 'pending');
  const totalOutstanding = activeLoans.reduce((s, l) => s + Number(l.outstanding_balance), 0);
  const totalDisbursed = loans
    .filter((l) => l.status === 'disbursed' || l.status === 'completed')
    .reduce((s, l) => s + Number(l.principal_amount), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <HandCoins className="h-5 w-5 text-[#087443]" />
          {t('loans')}
        </h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          {lang === 'bn' ? 'নতুন লোন' : 'New Loan'}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white border border-slate-100 rounded-2xl p-3">
          <p className="text-[10px] text-slate-500">{lang === 'bn' ? 'মোট বিতরণ' : 'Disbursed'}</p>
          <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">{money(totalDisbursed, false)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-3">
          <p className="text-[10px] text-slate-500">{lang === 'bn' ? 'বাকি স্থিতি' : 'Outstanding'}</p>
          <p className="text-sm font-bold text-amber-600 tabular-nums mt-0.5">{money(totalOutstanding, false)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-3">
          <p className="text-[10px] text-slate-500">{lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending'}</p>
          <p className="text-sm font-bold text-blue-600 tabular-nums mt-0.5">{num(pendingLoans.length)}</p>
        </div>
      </div>

      {/* Application Form */}
      {showForm && (
        <form onSubmit={handleApply} className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'লোন আবেদন ফরম' : 'Loan Application'}
          </h3>
          <select
            required
            value={form.member_id}
            onChange={(e) => setForm({ ...form, member_id: e.target.value })}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">{lang === 'bn' ? 'সদস্য নির্বাচন করুন' : 'Select member'}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.member_code} — {m.full_name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.loan_type}
              onChange={(e) => setForm({ ...form, loan_type: e.target.value as any })}
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="general">{t('generalLoan')}</option>
              <option value="cc">{t('ccLoan')}</option>
              <option value="special">{t('specialLoan')}</option>
              <option value="emergency">{lang === 'bn' ? 'জরুরি লোন' : 'Emergency'}</option>
            </select>
            <select
              value={form.interest_method}
              onChange={(e) => setForm({ ...form, interest_method: e.target.value as any })}
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="flat">{lang === 'bn' ? 'ফ্ল্যাট সুদ' : 'Flat Interest'}</option>
              <option value="reducing">{lang === 'bn' ? 'ক্রমহ্রাসমান (Reducing)' : 'Reducing Balance'}</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              required
              value={form.principal_amount}
              onChange={(e) => setForm({ ...form, principal_amount: e.target.value })}
              placeholder={lang === 'bn' ? 'টাকা' : 'Amount'}
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="number"
              required
              step="0.5"
              value={form.interest_rate}
              onChange={(e) => setForm({ ...form, interest_rate: e.target.value })}
              placeholder="Rate %"
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="number"
              required
              value={form.duration_months}
              onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
              placeholder={lang === 'bn' ? 'মাস' : 'Months'}
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 text-xs space-y-1 tabular-nums">
            <div className="flex justify-between">
              <span>{lang === 'bn' ? 'মোট সুদ:' : 'Total Interest:'}</span>
              <span className="font-bold">{money(preview.totalInterest)}</span>
            </div>
            <div className="flex justify-between">
              <span>{lang === 'bn' ? 'মোট পরিশোধ:' : 'Total Payable:'}</span>
              <span className="font-bold">{money(preview.totalPayable)}</span>
            </div>
            <div className="flex justify-between text-[#087443] font-bold">
              <span>{lang === 'bn' ? `প্রতি কিস্তি (${num(preview.installmentCount)} টি):` : `Installment (×${preview.installmentCount}):`}</span>
              <span>{money(preview.installmentAmount)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              value={form.guarantor_name}
              onChange={(e) => setForm({ ...form, guarantor_name: e.target.value })}
              placeholder={lang === 'bn' ? 'জামিনদারের নাম' : 'Guarantor Name'}
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              value={form.guarantor_phone}
              onChange={(e) => setForm({ ...form, guarantor_phone: e.target.value })}
              placeholder={lang === 'bn' ? 'জামিনদারের ফোন' : 'Guarantor Phone'}
              className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <input
            value={form.purpose}
            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            placeholder={lang === 'bn' ? 'লোনের উদ্দেশ্য' : 'Loan Purpose'}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
          />

          <div className="flex gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="flex-1 h-10 rounded-xl border border-slate-200 text-xs font-semibold">
              {t('cancel')}
            </button>
            <button type="submit" disabled={submitting} className="flex-1 h-10 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center justify-center gap-1.5">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t('submit')}
            </button>
          </div>
        </form>
      )}

      {/* Loan List */}
      {isLoading ? (
        <div className="py-10 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
        </div>
      ) : (
        <div className="space-y-2.5">
          {loans.map((loan) => (
            <div key={loan.id} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {loan.sh_members?.full_name} ({loan.loan_no})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {loan.loan_type.toUpperCase()} • {loan.interest_method} • {loan.interest_rate}% • {date(loan.disbursed_date || loan.application_date)}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    loan.status === 'disbursed'
                      ? 'bg-emerald-50 text-[#087443]'
                      : loan.status === 'pending'
                        ? 'bg-amber-50 text-amber-700'
                        : loan.status === 'completed'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-red-50 text-red-700'
                  }`}
                >
                  {loan.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-50 text-xs tabular-nums">
                <div>
                  <p className="text-slate-400 text-[10px]">{lang === 'bn' ? 'মূল টাকা' : 'Principal'}</p>
                  <p className="font-bold">{money(loan.principal_amount, false)}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">{lang === 'bn' ? 'কিস্তি' : 'Installment'}</p>
                  <p className="font-bold">{money(loan.installment_amount, false)}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 text-[10px]">{lang === 'bn' ? 'বাকি' : 'Due'}</p>
                  <p className="font-bold text-amber-600">{money(loan.outstanding_balance, false)}</p>
                </div>
              </div>

              {isAdmin && loan.status === 'pending' && (
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleApprove(loan.id)}
                    className="flex-1 h-9 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {lang === 'bn' ? 'অনুমোদন ও বিতরণ' : 'Approve & Disburse'}
                  </button>
                  <button
                    onClick={() => handleReject(loan.id)}
                    className="h-9 px-3 rounded-xl border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    {lang === 'bn' ? 'বাতিল' : 'Reject'}
                  </button>
                </div>
              )}

              {isStaff && loan.status === 'disbursed' && (
                <a
                  href={`/collections?member=${loan.member_id}`}
                  className="block text-center h-9 leading-9 rounded-xl bg-emerald-50 text-[#087443] text-xs font-semibold hover:bg-emerald-100"
                >
                  {lang === 'bn' ? 'কিস্তি আদায় করুন' : 'Collect Installment'}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
