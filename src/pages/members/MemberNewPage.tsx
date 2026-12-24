import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, UserPlus } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function MemberNewPage() {
  const { org } = useAuth();
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: () => somitiService.getBranches(),
  });

  const [form, setForm] = useState({
    full_name: '',
    father_or_spouse: '',
    phone: '',
    email: '',
    nid: '',
    address: '',
    branch_id: '',
    member_code: '',
    initial_deposit: '',
    joining_date: new Date().toISOString().slice(0, 10),
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    setSubmitting(true);
    try {
      const m = await somitiService.registerMember(org.id, {
        ...form,
        branch_id: form.branch_id || branches[0]?.id,
        initial_deposit: form.initial_deposit ? Number(form.initial_deposit) : 0,
      });
      await queryClient.invalidateQueries({ queryKey: ['members'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      showToast(
        lang === 'bn'
          ? `নতুন সদস্য নিবন্ধিত হয়েছে (${m.member_code})`
          : `Member registered (${m.member_code})`
      );
      navigate(`/members/${m.id}`);
    } catch (err: any) {
      showToast(err?.message || 'Registration failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white border border-slate-100 rounded-2xl p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#087443] flex items-center justify-center">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{t('newMember')}</h2>
            <p className="text-xs text-slate-500">
              {lang === 'bn' ? 'সদস্যের তথ্য পূরণ করে নিবন্ধন করুন' : 'Fill in details to register a member'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">{t('fullName')} *</label>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">{t('phone')} *</label>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {lang === 'bn' ? 'সদস্য আইডি (ঐচ্ছিক)' : 'Member ID (Optional)'}
              </label>
              <input
                value={form.member_code}
                onChange={(e) => setForm({ ...form, member_code: e.target.value })}
                placeholder="Auto"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {lang === 'bn' ? 'পিতা / স্বামীর নাম' : "Father / Spouse Name"}
              </label>
              <input
                value={form.father_or_spouse}
                onChange={(e) => setForm({ ...form, father_or_spouse: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {lang === 'bn' ? 'এলাকা / শাখা' : 'Area / Branch'}
              </label>
              <select
                value={form.branch_id}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select'}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {lang === 'bn' ? b.name_bn : b.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {lang === 'bn' ? 'জাতীয় পরিচয়পত্র (NID)' : 'National ID (NID)'}
              </label>
              <input
                value={form.nid}
                onChange={(e) => setForm({ ...form, nid: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {lang === 'bn' ? 'ভর্তির তারিখ' : 'Joining Date'}
              </label>
              <input
                type="date"
                value={form.joining_date}
                onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'ঠিকানা' : 'Address'}
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              {lang === 'bn' ? 'প্রাথমিক সঞ্চয় জমা (৳)' : 'Initial Deposit (BDT)'}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.initial_deposit}
              onChange={(e) => setForm({ ...form, initial_deposit: e.target.value })}
              placeholder="0.00"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex-1 h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 h-11 rounded-xl bg-[#087443] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
