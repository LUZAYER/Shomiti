import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ClipboardCheck,
  Users,
  UserPlus,
  HandCoins,
  PiggyBank,
  CalendarCheck,
  MinusCircle,
  PlusCircle,
  FileBarChart2,
  Wallet,
  Share2,
  Calculator,
  ClipboardList,
  BookOpen,
  Briefcase,
  Banknote,
  MessageSquare,
  Bell,
  Settings,
  LogOut,
  ArrowDownLeft,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

export function MenuPage() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { signOut } = useAuth();

  const sections = [
    {
      title: t('dailyWork'),
      items: [
        { to: '/collections', label: t('dailyCollection'), icon: ClipboardCheck, color: 'bg-emerald-50 text-[#087443]' },
        { to: '/members', label: t('members'), icon: Users, color: 'bg-blue-50 text-blue-600' },
        { to: '/members/new', label: t('newMember'), icon: UserPlus, color: 'bg-violet-50 text-violet-600' },
        { to: '/loans', label: t('loans'), icon: HandCoins, color: 'bg-amber-50 text-amber-600' },
        { to: '/dps', label: t('dpsFdr'), icon: PiggyBank, color: 'bg-teal-50 text-teal-600' },
        { to: '/today-accounts', label: t('todayAccounts'), icon: CalendarCheck, color: 'bg-sky-50 text-sky-600' },
        { to: '/expenses', label: t('expenses'), icon: MinusCircle, color: 'bg-rose-50 text-rose-600' },
        { to: '/income', label: t('income'), icon: PlusCircle, color: 'bg-green-50 text-green-600' },
        { to: '/reports', label: t('reports'), icon: FileBarChart2, color: 'bg-indigo-50 text-indigo-600' },
        { to: '/cash-in-hand', label: t('cashInHand'), icon: Wallet, color: 'bg-emerald-50 text-emerald-700' },
      ],
    },
    {
      title: t('officeWork'),
      items: [
        { to: '/shares', label: t('shares'), icon: Share2, color: 'bg-amber-50 text-amber-700' },
        { to: '/withdrawals', label: lang === 'bn' ? 'সঞ্চয় উত্তোলন' : 'Account Withdrawal', icon: ArrowDownLeft, color: 'bg-rose-50 text-rose-600' },
        { to: '/accounting', label: t('accounting'), icon: Calculator, color: 'bg-slate-100 text-slate-700' },
        { to: '/collection-sheet', label: t('collectionSheet'), icon: ClipboardList, color: 'bg-emerald-50 text-[#087443]' },
        { to: '/cashbook', label: t('cashbook'), icon: BookOpen, color: 'bg-blue-50 text-blue-700' },
        { to: '/employees', label: t('employees'), icon: Briefcase, color: 'bg-indigo-50 text-indigo-700' },
        { to: '/salary', label: t('salary'), icon: Banknote, color: 'bg-teal-50 text-teal-700' },
        { to: '/notifications', label: t('sms'), icon: MessageSquare, color: 'bg-sky-50 text-sky-700' },
        { to: '/notifications', label: t('notifications'), icon: Bell, color: 'bg-amber-50 text-amber-600' },
        { to: '/settings', label: t('officeSetup'), icon: Settings, color: 'bg-slate-100 text-slate-700' },
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <div key={section.title}>
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide px-1 mb-2">
            {section.title}
          </h2>
          <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100 overflow-hidden">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => navigate(item.to)}
                  className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
                >
                  <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="flex-1 text-sm font-semibold text-slate-800">{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div>
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide px-1 mb-2">
          {t('appSection')}
        </h2>
        <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          <button
            onClick={() => navigate('/passbook')}
            className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-slate-50 text-left"
          >
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-[#087443] flex items-center justify-center">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <span className="flex-1 text-sm font-semibold text-slate-800">{t('passbook')}</span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
          <button
            onClick={async () => {
              await signOut();
              navigate('/login');
            }}
            className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-red-50 text-left"
          >
            <div className="h-9 w-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <LogOut className="h-4.5 w-4.5" />
            </div>
            <span className="flex-1 text-sm font-semibold text-red-600">{t('logout')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
