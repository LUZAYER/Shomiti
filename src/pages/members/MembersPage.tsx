import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, UserPlus, Download, ChevronRight, Loader2, Phone } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { exportToCsv } from '@/lib/export/csv';

export function MembersPage() {
  const navigate = useNavigate();
  const { lang, t, money, num, date } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['members', search, statusFilter],
    queryFn: () => somitiService.getMembers(search, statusFilter),
  });

  const handleExport = () => {
    exportToCsv(
      'somiti-members.csv',
      ['Member ID', 'Name', 'Phone', 'Area', 'Status', 'Joining Date', 'Savings', 'DPS', 'Shares', 'Loan Balance'],
      members.map((m) => [
        m.member_code,
        m.full_name,
        m.phone,
        m.sh_branches?.name_en || '',
        m.status,
        m.joining_date,
        m.savings_balance,
        m.dps_balance,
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
          <option value="active">{lang === 'bn' ? 'চালু' : 'Active'}</option>
          <option value="pending">{lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending'}</option>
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
            <button
              key={m.id}
              onClick={() => navigate(`/members/${m.id}`)}
              className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="h-11 w-11 rounded-full bg-[#e6f4ec] text-[#087443] font-bold flex items-center justify-center shrink-0 text-sm">
                {m.full_name.slice(0, 1)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-sm text-slate-900 truncate">{m.full_name}</p>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                    {m.member_code}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {m.phone}
                  </span>
                  <span>{lang === 'bn' ? m.sh_branches?.name_bn : m.sh_branches?.name_en}</span>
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
              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
