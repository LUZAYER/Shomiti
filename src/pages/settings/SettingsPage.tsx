import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Settings, Building2, Globe, KeyRound, LogOut, Plus } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase/client';
import { useNavigate } from 'react-router-dom';

export function SettingsPage() {
  const { org, profile, isAdmin, signOut } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: () => somitiService.getBranches(),
  });

  const [newPassword, setNewPassword] = useState('');
  const [branchNameBn, setBranchNameBn] = useState('');
  const [branchNameEn, setBranchNameEn] = useState('');
  const [branchCode, setBranchCode] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      showToast(error.message, 'error');
    } else {
      setNewPassword('');
      showToast(lang === 'bn' ? 'পাসওয়ার্ড পরিবর্তন হয়েছে' : 'Password updated');
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    try {
      await somitiService.createBranch(org.id, {
        name_bn: branchNameBn,
        name_en: branchNameEn,
        code: branchCode.toUpperCase(),
      });
      setBranchNameBn('');
      setBranchNameEn('');
      setBranchCode('');
      await queryClient.invalidateQueries({ queryKey: ['branches'] });
      showToast(lang === 'bn' ? 'এলাকা/শাখা যোগ হয়েছে' : 'Branch added');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <Settings className="h-5 w-5 text-[#087443]" />
        {t('settings')}
      </h2>

      {/* Organization Info */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 space-y-2 text-sm">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <Building2 className="h-4 w-4 text-[#087443]" />
          {org ? (lang === 'bn' ? org.name_bn : org.name_en) : t('appName')}
        </div>
        <p className="text-xs text-slate-500">{org?.address} • {org?.phone}</p>
        <p className="text-xs text-slate-500">
          {profile?.full_name} ({profile?.role})
        </p>
      </div>

      {/* Language */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Globe className="h-4 w-4 text-[#087443]" />
          {t('language')}
        </div>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-full">
          <button onClick={() => setLang('bn')} className={`px-3 py-1 rounded-full text-xs font-semibold ${lang === 'bn' ? 'bg-white text-[#087443] shadow-xs' : 'text-slate-600'}`}>
            বাংলা
          </button>
          <button onClick={() => setLang('en')} className={`px-3 py-1 rounded-full text-xs font-semibold ${lang === 'en' ? 'bg-white text-[#087443] shadow-xs' : 'text-slate-600'}`}>
            English
          </button>
        </div>
      </div>

      {/* Branches / Areas (Admin) */}
      {isAdmin && (
        <div className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold">{lang === 'bn' ? 'এলাকা / শাখা সেটআপ' : 'Areas / Branches'}</h3>
          <div className="space-y-1.5 text-xs">
            {branches.map((b) => (
              <div key={b.id} className="flex justify-between py-1.5 border-b border-slate-50">
                <span className="font-semibold">{b.name_bn} ({b.name_en})</span>
                <span className="text-slate-400">{b.code}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddBranch} className="grid grid-cols-3 gap-2 pt-2">
            <input required value={branchNameBn} onChange={(e) => setBranchNameBn(e.target.value)} placeholder="বাংলা নাম" className="h-9 px-2 rounded-lg border border-slate-200 text-xs" />
            <input required value={branchNameEn} onChange={(e) => setBranchNameEn(e.target.value)} placeholder="English" className="h-9 px-2 rounded-lg border border-slate-200 text-xs" />
            <input required value={branchCode} onChange={(e) => setBranchCode(e.target.value)} placeholder="CODE" className="h-9 px-2 rounded-lg border border-slate-200 text-xs" />
            <button type="submit" className="col-span-3 h-9 rounded-lg bg-[#087443] text-white text-xs font-semibold flex items-center justify-center gap-1">
              <Plus className="h-3.5 w-3.5" /> {lang === 'bn' ? 'এলাকা যোগ করুন' : 'Add Area'}
            </button>
          </form>
        </div>
      )}

      {/* Password Change */}
      <form onSubmit={handlePasswordChange} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <KeyRound className="h-4 w-4 text-[#087443]" />
          {t('changePassword')}
        </div>
        <input
          type="password"
          required
          minLength={6}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={lang === 'bn' ? 'নতুন পাসওয়ার্ড (ন্যূনতম ৬ অক্ষর)' : 'New Password (min 6 chars)'}
          className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
        />
        <button type="submit" className="w-full h-10 rounded-xl bg-slate-900 text-white text-xs font-semibold">
          {t('save')}
        </button>
      </form>

      <button
        onClick={async () => {
          await signOut();
          navigate('/login');
        }}
        className="w-full h-11 rounded-xl bg-red-50 text-red-600 border border-red-200 text-sm font-semibold flex items-center justify-center gap-2"
      >
        <LogOut className="h-4 w-4" />
        {t('logout')}
      </button>
    </div>
  );
}
