import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Eye,
  EyeOff,
  Check,
  Briefcase,
  User,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export function AuthPage() {
  const { signIn, signUp, resetPassword } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'staff' | 'member'>('staff');
  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [regRole, setRegRole] = useState<'admin' | 'collection_officer' | 'accountant' | 'member'>('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await signIn(identifier, password, mode);
        showToast(lang === 'bn' ? 'সফলভাবে লগইন হয়েছে' : 'Signed in successfully');
        navigate(mode === 'member' ? '/passbook' : '/');
      } else if (tab === 'register') {
        const res = await signUp({
          email: identifier,
          password,
          fullName,
          phone,
          role: mode === 'member' ? 'member' : regRole,
          memberCode: mode === 'member' ? memberCode : undefined,
        });
        if (res.needsConfirmation) {
          setInfoMsg(
            lang === 'bn'
              ? 'আপনার ইমেইলে একটি নিশ্চিতকরণ লিংক পাঠানো হয়েছে। যাচাই করে লগইন করুন।'
              : 'Confirmation link sent to your email. Please verify and sign in.'
          );
        } else {
          showToast(lang === 'bn' ? 'অ্যাকাউন্ট তৈরি হয়েছে!' : 'Account created!');
          navigate(mode === 'member' ? '/passbook' : '/');
        }
      } else {
        await resetPassword(identifier);
        setInfoMsg(
          lang === 'bn'
            ? 'পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে।'
            : 'Password reset link sent to your email.'
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || (lang === 'bn' ? 'একটি ত্রুটি ঘটেছে' : 'Authentication failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f2f7f4] flex flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="h-20 w-20 rounded-2xl bg-[#087443] shadow-sm flex items-center justify-center mb-3">
            <BookOpen className="h-10 w-10 text-white" strokeWidth={2.2} />
          </div>
          <h1 className="text-2xl font-bold text-[#087443] tracking-tight">{t('appName')}</h1>
          <p className="text-xs text-slate-500 mt-0.5">{t('appSubtitle')}</p>
        </div>

        {/* Language Pill Toggle */}
        <div className="flex justify-center mb-5">
          <div className="inline-flex bg-white border border-slate-200 rounded-full p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                lang === 'bn' ? 'bg-[#d9f0e2] text-[#087443]' : 'text-slate-600'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                lang === 'en' ? 'bg-[#d9f0e2] text-[#087443]' : 'text-slate-600'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            Supabase environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are not set.
          </div>
        )}

        {/* Staff / Member Toggle */}
        <div className="grid grid-cols-2 bg-white border border-slate-200 rounded-xl p-1 mb-5 shadow-xs">
          <button
            type="button"
            onClick={() => setMode('staff')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'staff'
                ? 'bg-[#e6f4ec] text-[#087443] border border-[#087443]/30'
                : 'text-slate-600'
            }`}
          >
            {mode === 'staff' ? <Check className="h-4 w-4" /> : <Briefcase className="h-4 w-4" />}
            {t('staff')}
          </button>
          <button
            type="button"
            onClick={() => setMode('member')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'member'
                ? 'bg-[#e6f4ec] text-[#087443] border border-[#087443]/30'
                : 'text-slate-600'
            }`}
          >
            {mode === 'member' ? <Check className="h-4 w-4" /> : <User className="h-4 w-4" />}
            {t('member')}
          </button>
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === 'register' && (
            <>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('fullName')}
                className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30 focus:border-[#087443]"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t('phone')}
                className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30 focus:border-[#087443]"
              />
              {mode === 'member' ? (
                <input
                  type="text"
                  value={memberCode}
                  onChange={(e) => setMemberCode(e.target.value)}
                  placeholder={lang === 'bn' ? 'সদস্য আইডি (যেমন: 1002-1)' : 'Member ID (e.g. 1002-1)'}
                  className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30 focus:border-[#087443]"
                />
              ) : (
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as any)}
                  className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30 focus:border-[#087443]"
                >
                  <option value="admin">{lang === 'bn' ? 'প্রশাসক (Admin)' : 'Administrator'}</option>
                  <option value="accountant">{lang === 'bn' ? 'হিসাবরক্ষক (Accountant)' : 'Accountant'}</option>
                  <option value="collection_officer">
                    {lang === 'bn' ? 'কালেকশন অফিসার (Field Officer)' : 'Collection Officer'}
                  </option>
                </select>
              )}
            </>
          )}

          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              tab === 'login'
                ? mode === 'staff'
                  ? t('mobileOrEmail')
                  : t('memberIdOrEmail')
                : lang === 'bn'
                  ? 'ইমেইল ঠিকানা'
                  : 'Email Address'
            }
            className="w-full h-12 px-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30 focus:border-[#087443]"
          />

          {tab !== 'reset' && (
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('password')}
                className="w-full h-12 pl-4 pr-11 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#087443]/30 focus:border-[#087443]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl bg-[#087443] hover:bg-[#065c35] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-sm"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {tab === 'login' ? t('login') : tab === 'register' ? t('register') : t('resetPassword')}
          </button>
        </form>

        {/* Helper caption */}
        <p className="text-[11px] text-center text-slate-500 mt-4 leading-relaxed">
          {mode === 'staff'
            ? lang === 'bn'
              ? 'সফটওয়্যারে নিবন্ধিত ইমেইল বা মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন।'
              : 'Sign in with your registered staff email or mobile number and password.'
            : lang === 'bn'
              ? 'সদস্য আইডি পাসবইয়ে লেখা আছে। ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।'
              : 'Your member ID is printed on your passbook. Sign in with your account credentials.'}
        </p>

        {/* Switch tabs */}
        <div className="mt-5 flex flex-col gap-2">
          {tab === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="w-full h-11 rounded-xl border border-[#087443]/30 bg-white text-[#087443] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-50"
              >
                <ShieldCheck className="h-4 w-4" />
                {lang === 'bn' ? 'নতুন অ্যাকাউন্ট তৈরি করুন (Supabase Auth)' : 'Create New Account (Supabase Auth)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('reset');
                  setErrorMsg(null);
                }}
                className="text-xs text-slate-500 hover:text-[#087443] py-1"
              >
                {t('forgotPassword')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="w-full h-11 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              {lang === 'bn' ? 'লগইন স্ক্রিনে ফিরে যান' : 'Back to Login'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
