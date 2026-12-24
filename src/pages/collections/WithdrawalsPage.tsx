import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, Loader2 } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function WithdrawalsPage() {
  const queryClient = useQueryClient();
  const { lang, t, money, date } = useLanguage();
  const { showToast } = useToast();

  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });

  const { data: txList = [] } = useQuery({
    queryKey: ['savings-tx'],
    queryFn: () => somitiService.getSavingsTransactions(),
  });

  const withdrawals = txList.filter((x) => x.tx_type === 'withdrawal');
  const [memberId, setMemberId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'cash' | 'bank'>('cash');
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selected = members.find((m) => m.id === memberId);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId || Number(amount) <= 0) return;
    setSubmitting(true);
    try {
      await somitiService.withdrawSavings({
        member_id: memberId,
        amount: Number(amount),
        payment_method: method,
        description: desc || undefined,
      });
      setAmount('');
      setDesc('');
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'সঞ্চয় উত্তোলন সম্পন্ন হয়েছে' : 'Withdrawal completed');
    } catch (err: any) {
      showToast(err?.message || 'Withdrawal failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleWithdraw} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ArrowDownLeft className="h-4 w-4 text-rose-600" />
          {lang === 'bn' ? 'সঞ্চয় উত্তোলন' : 'Savings Withdrawal'}
        </h2>
        <select
          required
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
          className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">{lang === 'bn' ? 'সদস্য নির্বাচন করুন' : 'Select member'}</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.member_code} — {m.full_name} ({money(m.savings_balance, false)})
            </option>
          ))}
        </select>
        {selected && (
          <p className="text-xs text-[#087443] font-semibold">
            {lang === 'bn' ? 'বর্তমান সঞ্চয় স্থিতি:' : 'Available Balance:'} {money(selected.savings_balance)}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={lang === 'bn' ? 'পরিমাণ (৳)' : 'Amount'}
            className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
          />
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as any)}
            className="h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="cash">{lang === 'bn' ? 'নগদ' : 'Cash'}</option>
            <option value="bank">{lang === 'bn' ? 'ব্যাংক' : 'Bank'}</option>
          </select>
        </div>
        <input
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder={lang === 'bn' ? 'বিবরণ (ঐচ্ছিক)' : 'Description (optional)'}
          className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-rose-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {lang === 'bn' ? 'উত্তোলন নিশ্চিত করুন' : 'Confirm Withdrawal'}
        </button>
      </form>

      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm">
          {lang === 'bn' ? 'উত্তোলনের ইতিহাস' : 'Withdrawal History'}
        </div>
        <div className="divide-y divide-slate-100">
          {withdrawals.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">{t('noData')}</p>
          ) : (
            withdrawals.map((w) => (
              <div key={w.id} className="px-4 py-3 flex justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{w.sh_members?.full_name}</p>
                  <p className="text-slate-500">{date(w.tx_date)} • {w.receipt_no}</p>
                </div>
                <span className="font-bold text-rose-600 tabular-nums">- {money(w.amount)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
