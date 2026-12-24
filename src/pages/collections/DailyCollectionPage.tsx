import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Printer, Receipt } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import type { CollectionItem } from '@/types/database';

export function DailyCollectionPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { lang, t, money, date } = useLanguage();
  const { showToast } = useToast();

  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });

  const { data: loans = [] } = useQuery({
    queryKey: ['loans'],
    queryFn: () => somitiService.getLoans(),
  });

  const { data: dpsAccounts = [] } = useQuery({
    queryKey: ['dps-accounts'],
    queryFn: () => somitiService.getDpsAccounts(),
  });

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: () => somitiService.getCollections(),
  });

  const [memberId, setMemberId] = useState(searchParams.get('member') || '');
  const [colType, setColType] = useState<CollectionItem['collection_type']>('general_savings');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank' | 'mobile_banking'>('cash');
  const [colDate, setColDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [loanId, setLoanId] = useState('');
  const [dpsId, setDpsId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<{ receipt_no: string; amount: number; member: string; type: string } | null>(null);

  useEffect(() => {
    const param = searchParams.get('member');
    if (param) setMemberId(param);
  }, [searchParams]);

  const memberLoans = loans.filter((l) => l.member_id === memberId && l.status === 'disbursed');
  const memberDps = dpsAccounts.filter((d) => d.member_id === memberId && d.status === 'active');

  const typeLabels: Record<string, string> = {
    general_savings: lang === 'bn' ? 'সাধারণ সঞ্চয়' : 'General Savings',
    monthly_savings: lang === 'bn' ? 'মাসিক সঞ্চয়' : 'Monthly Savings',
    dps: lang === 'bn' ? 'ডিপিএস কিস্তি' : 'DPS Deposit',
    fdr: lang === 'bn' ? 'এফডিআর জমা' : 'FDR Deposit',
    share: lang === 'bn' ? 'শেয়ার ক্রয়' : 'Share Purchase',
    loan_installment: lang === 'bn' ? 'লোনের কিস্তি' : 'Loan Installment',
    other: lang === 'bn' ? 'অন্যান্য' : 'Other',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId || Number(amount) <= 0) return;
    setSubmitting(true);
    try {
      const res = await somitiService.recordCollection({
        member_id: memberId,
        collection_type: colType,
        amount: Number(amount),
        collection_date: colDate,
        payment_method: paymentMethod,
        description: description || undefined,
        loan_id: colType === 'loan_installment' ? loanId || undefined : undefined,
        dps_account_id: colType === 'dps' || colType === 'fdr' ? dpsId || undefined : undefined,
      });
      const member = members.find((m) => m.id === memberId);
      setLastReceipt({
        receipt_no: res.receipt_no,
        amount: Number(amount),
        member: member?.full_name || '',
        type: typeLabels[colType],
      });
      setAmount('');
      setDescription('');
      await queryClient.invalidateQueries();
      showToast(
        lang === 'bn'
          ? `আদায় সম্পন্ন হয়েছে (রসিদ: ${res.receipt_no})`
          : `Collection recorded (${res.receipt_no})`
      );
    } catch (err: any) {
      showToast(err?.message || 'Collection failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayTotal = collections
    .filter((c) => c.collection_date === todayStr)
    .reduce((s, c) => s + Number(c.amount), 0);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium">{t('todayCollection')}</p>
          <p className="text-xl font-bold text-[#087443] tabular-nums">{money(todayTotal)}</p>
        </div>
        <button
          onClick={() => window.print()}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1.5 no-print"
        >
          <Printer className="h-3.5 w-3.5" /> {t('print')}
        </button>
      </div>

      {lastReceipt && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-[#087443] shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-[#087443]">
                {lang === 'bn' ? 'রসিদ তৈরি হয়েছে:' : 'Receipt Generated:'} {lastReceipt.receipt_no}
              </p>
              <p className="text-emerald-900">
                {lastReceipt.member} • {lastReceipt.type} • {money(lastReceipt.amount)}
              </p>
            </div>
          </div>
          <button
            onClick={() => window.print()}
            className="text-xs font-semibold text-[#087443] underline shrink-0"
          >
            {t('print')}
          </button>
        </div>
      )}

      {/* Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3 no-print"
      >
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Receipt className="h-4 w-4 text-[#087443]" />
          {t('dailyCollection')}
        </h2>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">{t('member')} *</label>
          <select
            required
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">{lang === 'bn' ? 'সদস্য নির্বাচন করুন' : 'Select member'}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.member_code} — {m.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'আদায়ের খাত' : 'Type'}
            </label>
            <select
              value={colType}
              onChange={(e) => setColType(e.target.value as any)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {Object.entries(typeLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'পরিমাণ (৳)' : 'Amount (BDT)'} *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        {colType === 'loan_installment' && memberLoans.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'লোন হিসাব' : 'Loan Account'}
            </label>
            <select
              value={loanId}
              onChange={(e) => setLoanId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">{lang === 'bn' ? 'লোন নির্বাচন করুন' : 'Select loan'}</option>
              {memberLoans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.loan_no} — {lang === 'bn' ? 'বাকি' : 'Due'} {money(l.outstanding_balance)}
                </option>
              ))}
            </select>
          </div>
        )}

        {(colType === 'dps' || colType === 'fdr') && memberDps.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'ডিপিএস / এফডিআর হিসাব' : 'DPS / FDR Account'}
            </label>
            <select
              value={dpsId}
              onChange={(e) => setDpsId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">{lang === 'bn' ? 'হিসাব নির্বাচন করুন' : 'Select account'}</option>
              {memberDps.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.account_no} — {money(d.monthly_amount)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'তারিখ' : 'Date'}
            </label>
            <input
              type="date"
              value={colDate}
              onChange={(e) => setColDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'পদ্ধতি' : 'Method'}
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="cash">{lang === 'bn' ? 'নগদ (Cash)' : 'Cash'}</option>
              <option value="bank">{lang === 'bn' ? 'ব্যাংক (Bank)' : 'Bank'}</option>
              <option value="mobile_banking">{lang === 'bn' ? 'মোবাইল ব্যাংকিং' : 'Mobile Banking'}</option>
            </select>
          </div>
        </div>

        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={lang === 'bn' ? 'বিবরণ (ঐচ্ছিক)' : 'Description (optional)'}
          className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-[#087443] hover:bg-[#065c35] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {lang === 'bn' ? 'আদায় সংরক্ষণ করুন' : 'Record Collection'}
        </button>
      </form>

      {/* Register */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">
            {lang === 'bn' ? 'সাম্প্রতিক আদায় তালিকা' : 'Collection Register'}
          </h3>
        </div>
        {isLoading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
          </div>
        ) : collections.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">{t('noData')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {collections.map((c) => (
              <div key={c.id} className="px-4 py-3 flex items-center justify-between text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">
                    {c.sh_members?.full_name} ({c.sh_members?.member_code})
                  </p>
                  <p className="text-slate-500">
                    {typeLabels[c.collection_type]} • {date(c.collection_date)} • {c.receipt_no}
                  </p>
                </div>
                <span className="font-bold text-[#087443] tabular-nums ml-2 shrink-0">
                  + {money(c.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
