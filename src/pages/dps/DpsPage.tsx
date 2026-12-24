import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PiggyBank, Plus, Loader2 } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { calculateDpsMaturity } from '@/lib/calculations/finance';

export function DpsPage() {
  const { org, isStaff } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [schemeId, setSchemeId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: schemes = [] } = useQuery({
    queryKey: ['dps-schemes'],
    queryFn: () => somitiService.getDpsSchemes(),
  });
  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['dps-accounts'],
    queryFn: () => somitiService.getDpsAccounts(),
  });
  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });

  const selectedScheme = schemes.find((s) => s.id === schemeId) || schemes[0];
  const maturityPreview = selectedScheme
    ? calculateDpsMaturity({
        type: selectedScheme.scheme_type,
        amount: Number(selectedScheme.monthly_deposit),
        durationMonths: selectedScheme.duration_months,
        annualInterestRate: Number(selectedScheme.interest_rate),
      })
    : null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !memberId || !selectedScheme) return;
    setSubmitting(true);
    try {
      await somitiService.createDpsAccount(org.id, {
        member_id: memberId,
        scheme_id: selectedScheme.id,
        account_type: selectedScheme.scheme_type,
        monthly_amount: Number(selectedScheme.monthly_deposit),
        duration_months: selectedScheme.duration_months,
        interest_rate: Number(selectedScheme.interest_rate),
      });
      await queryClient.invalidateQueries({ queryKey: ['dps-accounts'] });
      setShowForm(false);
      showToast(lang === 'bn' ? 'ডিপিএস/এফডিআর হিসাব খোলা হয়েছে' : 'DPS/FDR account opened');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <PiggyBank className="h-5 w-5 text-[#087443]" />
          {t('dpsFdr')}
        </h2>
        {isStaff && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'নতুন হিসাব' : 'New Account'}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3">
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
          <select
            value={selectedScheme?.id || ''}
            onChange={(e) => setSchemeId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {lang === 'bn' ? s.name_bn : s.name_en} ({s.interest_rate}%)
              </option>
            ))}
          </select>
          {maturityPreview && (
            <div className="p-3 rounded-xl bg-emerald-50 text-xs space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span>{lang === 'bn' ? 'মোট জমা হবে:' : 'Total Deposit:'}</span>
                <span className="font-bold">{money(maturityPreview.totalDeposit)}</span>
              </div>
              <div className="flex justify-between text-[#087443] font-bold">
                <span>{lang === 'bn' ? 'আনুমানিক মেয়াদোত্তীর্ণ মূল্য:' : 'Expected Maturity:'}</span>
                <span>{money(maturityPreview.maturityAmount)}</span>
              </div>
            </div>
          )}
          <button type="submit" disabled={submitting} className="w-full h-10 rounded-xl bg-[#087443] text-white text-xs font-semibold">
            {submitting ? t('loading') : t('save')}
          </button>
        </form>
      )}

      {/* Active Accounts */}
      {isLoading ? (
        <div className="py-10 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
        </div>
      ) : accounts.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">{t('noData')}</div>
      ) : (
        <div className="space-y-2.5">
          {accounts.map((acc) => (
            <div key={acc.id} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-1.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {acc.sh_members?.full_name} ({acc.account_no})
                  </p>
                  <p className="text-slate-500">
                    {acc.account_type.toUpperCase()} • {acc.interest_rate}% • {num(acc.installments_paid)}/{num(acc.duration_months)}
                  </p>
                </div>
                <span className="font-bold text-[#087443] text-sm">{money(acc.total_deposited)}</span>
              </div>
              <div className="flex justify-between text-slate-500 pt-1.5 border-t border-slate-50">
                <span>{lang === 'bn' ? 'মাসিক/মূল:' : 'Amount:'} {money(acc.monthly_amount)}</span>
                <span>{lang === 'bn' ? 'মেয়াদ:' : 'Maturity:'} {date(acc.maturity_date)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
