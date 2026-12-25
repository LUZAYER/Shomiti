import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  UserPlus,
  Download,
  ChevronRight,
  Loader2,
  Phone,
  Check,
  X,
  Trash2,
} from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { exportToCsv } from '@/lib/export/csv';

export function MembersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const { lang, t, money, num, date } = useLanguage();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: allMembers = [], isLoading } = useQuery({
    queryKey: ['members', search, 'all'],
    queryFn: () => somitiService.getMembers(search, 'all'),
  });

  const pendingMembers = allMembers.filter((m) => m.status === 'pending');
  const members =
    statusFilter === 'all'
      ? allMembers.filter((m) => m.status !== 'closed')
      : allMembers.filter((m) => m.status === statusFilter);

  const handleReview = async (id: string, decision: 'approve' | 'decline') => {
    setBusyId(id);
    try {
      await somitiService.reviewMemberRegistration(id, decision);
      await queryClient.invalidateQueries();
      showToast(
        decision === 'approve'
          ? lang === 'bn' ? 'সদস্য নিবন্ধন অনুমোদিত হয়েছে' : 'Member approved'
          : lang === 'bn' ? 'নিবন্ধন প্রত্যাখ্যান করা হয়েছে' : 'Registration declined'
      );
    } catch (err: any) {
      showToast(err?.message || 'Action failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = window.confirm(
      lang === 'bn'
        ? `আপনি কি নিশ্চিতভাবে "${name}" কে মুছে ফেলতে চান?`
        : `Are you sure you want to delete "${name}"?`
    );
    if (!ok) return;
    setBusyId(id);
    try {
      await somitiService.deleteMember(id);
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'সদস্য মুছে ফেলা হয়েছে' : 'Member deleted');
    } catch (err: any) {
      showToast(err?.message || 'Delete failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = () => {
    exportToCsv(
      'somiti-members.csv',
      ['Member ID', 'Name', 'Phone', 'Status', 'Joining Date', 'Savings', 'Shares', 'Loan Balance'],
      members.map((m) => [
        m.member_code,
        m.full_name,
        m.phone,
        m.status,
        m.joining_date,
        m.savings_balance,
        m.share_balance,
        m.loan_balance,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('members')}</h2>
          <p className="text-xs text-slate-500">
            {num(members.length)} {lang === 'bn' ? 'জন সদস্য' : 'members'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            onClick={() => navigate('/members/new')}
            className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#065c35]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {t('newMember')}
          </button>
        </div>
      </div>

      {/* Pending approval banner */}
      {isAdmin && pendingMembers.length > 0 && statusFilter !== 'pending' && (
        <button
          onClick={() => setStatusFilter('pending')}
          className="w-full p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-left"
        >
          <div className="text-xs">
            <p className="font-bold text-amber-900">
              {lang === 'bn'
                ? `${num(pendingMembers.length)} টি নতুন নিবন্ধন অনুমোদনের অপেক্ষায়`
                : `${pendingMembers.length} pending registration(s)`}
            </p>
            <p className="text-amber-700 mt-0.5">
              {lang === 'bn' ? 'অনুমোদন বা প্রত্যাখ্যান করতে ট্যাপ করুন' : 'Tap to approve or decline'}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-xs font-bold">
            {num(pendingMembers.length)}
          </span>
        </button>
      )}

      {/* Search & Filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search')}
            className="w-full h-11 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700"
        >
          <option value="all">{lang === 'bn' ? 'সকল' : 'All'}</option>
          <option value="pending">
            {lang === 'bn' ? `অপেক্ষমাণ (${num(pendingMembers.length)})` : `Pending (${pendingMembers.length})`}
          </option>
          <option value="active">{lang === 'bn' ? 'চালু' : 'Active'}</option>
          <option value="inactive">{lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}</option>
        </select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#087443]" />
        </div>
      ) : members.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-sm text-slate-500">
          {t('noData')}
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          {members.map((m) => (
            <div key={m.id} className="px-4 py-3.5 space-y-2.5">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate(`/members/${m.id}`)}
                  className="flex-1 flex items-center gap-3 text-left min-w-0"
                >
                  <div className="h-11 w-11 rounded-full bg-[#e6f4ec] text-[#087443] font-bold flex items-center justify-center shrink-0 text-sm">
                    {m.full_name.slice(0, 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-sm text-slate-900 truncate">{m.full_name}</p>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                        {m.member_code}
                      </span>
                      {m.status === 'pending' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                          {lang === 'bn' ? 'অপেক্ষমাণ' : 'PENDING'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {m.phone}
                      </span>
                      <span className="hidden sm:inline">{date(m.joining_date)}</span>
                    </div>
                    <div className="flex gap-3 mt-1.5 text-[11px] tabular-nums">
                      <span className="text-[#087443] font-semibold">
                        {lang === 'bn' ? 'সঞ্চয়:' : 'Savings:'} {money(m.savings_balance, false)}
                      </span>
                      {Number(m.loan_balance) > 0 && (
                        <span className="text-amber-600 font-semibold">
                          {lang === 'bn' ? 'লোন:' : 'Loan:'} {money(m.loan_balance, false)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(m.id, m.full_name)}
                      disabled={busyId === m.id}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title={lang === 'bn' ? 'মুছে ফেলুন' : 'Delete member'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => navigate(`/members/${m.id}`)}
                    className="p-1 text-slate-400"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isAdmin && m.status === 'pending' && (
                <div className="flex gap-2 pl-14">
                  <button
                    onClick={() => handleReview(m.id, 'approve')}
                    disabled={busyId === m.id}
                    className="flex-1 h-9 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {lang === 'bn' ? 'অনুমোদন করুন' : 'Approve'}
                  </button>
                  <button
                    onClick={() => handleReview(m.id, 'decline')}
                    disabled={busyId === m.id}
                    className="flex-1 h-9 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" />
                    {lang === 'bn' ? 'প্রত্যাখ্যান' : 'Decline'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
