import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Wallet,
  Users,
  HandCoins,
  Menu,
  RefreshCw,
  ArrowLeft,
  WifiOff,
  FileBarChart2,
  BookOpen,
  Settings,
  Bell,
  LogOut,
  TrendingDown,
  TrendingUp,
  Briefcase,
  Banknote,
  ClipboardList,
  Calculator,
  Share2,
  MoreVertical,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQueryClient } from '@tanstack/react-query';

export function AppLayout() {
  const { org, profile, isStaff, isReadOnly, signOut } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(navigator.onLine);
  const [refreshing, setRefreshing] = useState(false);
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setTimeout(() => setRefreshing(false), 500);
  };

  const orgTitle = org ? (lang === 'bn' ? org.name_bn : org.name_en) : t('appName');
  const isHome = location.pathname === '/' || location.pathname === '/dashboard';
  const isMemberCleanShell = !isStaff && (location.pathname === '/' || location.pathname === '/passbook');

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-[#f2f7f4] text-slate-900">
        <header className="sticky top-0 z-30 bg-[#f2f7f4]/95 backdrop-blur safe-top no-print">
          <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2 relative">
            <div className="flex items-center gap-2 min-w-0">
              {!isMemberCleanShell && (
                <button
                  onClick={() => navigate('/passbook')}
                  className="p-1.5 -ml-1.5 rounded-full hover:bg-black/5"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5 text-slate-800" />
                </button>
              )}
              <h1 className="text-[19px] font-bold text-slate-900 truncate">{orgTitle}</h1>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleRefresh}
                className="p-2 rounded-full hover:bg-black/5 text-slate-800"
                title={t('refresh')}
              >
                <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setMemberMenuOpen((v) => !v)}
                className="p-2 rounded-full hover:bg-black/5 text-slate-800"
                aria-label="Menu"
              >
                <MoreVertical className="h-5 w-5" />
              </button>
            </div>

            {memberMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMemberMenuOpen(false)}
                />
                <div className="absolute right-3 top-12 z-50 w-48 bg-[#edf4ef] border border-slate-200 rounded-xl shadow-lg py-1.5 overflow-hidden">
                  <button
                    onClick={() => {
                      setMemberMenuOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full px-4 py-3 text-left text-[15px] text-slate-800 hover:bg-black/5"
                  >
                    {t('settings')}
                  </button>
                  <button
                    onClick={() => {
                      setMemberMenuOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full px-4 py-3 text-left text-[15px] text-slate-800 hover:bg-black/5"
                  >
                    {t('changePassword')}
                  </button>
                  <button
                    onClick={async () => {
                      setMemberMenuOpen(false);
                      await signOut();
                      navigate('/login');
                    }}
                    className="w-full px-4 py-3 text-left text-[15px] text-slate-800 hover:bg-black/5"
                  >
                    {t('logout')}
                  </button>
                </div>
              </>
            )}
          </div>
          {!online && (
            <div className="bg-amber-500 text-white text-xs py-1.5 px-4 flex items-center justify-center gap-2">
              <WifiOff className="h-3.5 w-3.5" />
              {t('offlineBanner')}
            </div>
          )}
          {isReadOnly && (
            <div className="bg-sky-600 text-white text-xs py-1.5 px-4 text-center font-medium">
              {lang === 'bn'
                ? 'প্রিভিউ মোড: আপনি সকল তথ্য দেখতে পারবেন, কিন্তু কোনো পরিবর্তন করতে পারবেন না।'
                : 'Preview Mode: You have read-only access to view all data.'}
            </div>
          )}
        </header>

        <main className="max-w-lg mx-auto px-3.5 pt-2 pb-10">
          <Outlet />
        </main>
      </div>
    );
  }

  const roleLabels: Record<string, string> = {
    super_admin: lang === 'bn' ? 'প্রতিষ্ঠান প্রধান (সুপার অ্যাডমিন)' : 'Super Admin',
    admin: lang === 'bn' ? 'প্রশাসক' : 'Administrator',
    accountant: lang === 'bn' ? 'হিসাবরক্ষক' : 'Accountant',
    collection_officer: lang === 'bn' ? 'কালেকশন অফিসার' : 'Collection Officer',
    employee: lang === 'bn' ? 'কর্মচারী' : 'Employee',
    viewer: lang === 'bn' ? 'প্রিভিউ অ্যাডমিন (শুধু দেখা)' : 'Preview Admin (Read-Only)',
    member: lang === 'bn' ? 'সদস্য' : 'Member',
  };

  const staffSidebarItems = [
    { to: '/', label: t('home'), icon: Home },
    { to: '/collections', label: t('dailyCollection'), icon: Wallet },
    { to: '/members', label: t('members'), icon: Users },
    { to: '/loans', label: t('loans'), icon: HandCoins },
    { to: '/shares', label: t('shares'), icon: Share2 },
    { to: '/income', label: t('income'), icon: TrendingUp },
    { to: '/expenses', label: t('expenses'), icon: TrendingDown },
    { to: '/cash-in-hand', label: t('cashInHand'), icon: Banknote },
    { to: '/accounting', label: t('accounting'), icon: Calculator },
    { to: '/collection-sheet', label: t('collectionSheet'), icon: ClipboardList },
    { to: '/reports', label: t('reports'), icon: FileBarChart2 },
    { to: '/employees', label: t('employees'), icon: Briefcase },
    { to: '/passbook', label: t('passbook'), icon: BookOpen },
    { to: '/notifications', label: t('notifications'), icon: Bell },
    { to: '/settings', label: t('settings'), icon: Settings },
  ];

  const memberSidebarItems = [
    { to: '/passbook', label: t('passbook'), icon: BookOpen },
    { to: '/loans', label: t('loans'), icon: HandCoins },
    { to: '/notifications', label: t('notifications'), icon: Bell },
    { to: '/settings', label: t('settings'), icon: Settings },
  ];

  const sidebarItems = isStaff ? staffSidebarItems : memberSidebarItems;

  const mobileTabs = isStaff
    ? [
        { to: '/', label: t('home'), icon: Home },
        { to: '/collections', label: t('collections'), icon: Wallet },
        { to: '/members', label: t('members'), icon: Users },
        { to: '/loans', label: t('loans'), icon: HandCoins },
        { to: '/menu', label: t('menu'), icon: Menu },
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#f2f7f4] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-emerald-100 no-print">
        <div className="bg-[#087443] text-white px-5 py-5 flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-white flex items-center justify-center shrink-0 overflow-hidden p-0.5">
            <img src="/logo.jpeg" alt="Logo" className="h-full w-full object-contain rounded-full" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base truncate">{t('appName')}</div>
            <div className="text-xs text-emerald-100 truncate">
              {roleLabels[profile?.role ?? 'member']}
            </div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#e6f4ec] text-[#087443] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-100 space-y-2">
          <button
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
            className="w-full py-2 px-3 rounded-lg bg-emerald-50 text-[#087443] text-xs font-semibold hover:bg-emerald-100 transition-colors"
          >
            {lang === 'bn' ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
          </button>
          <button
            onClick={async () => {
              await signOut();
              navigate('/login');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-red-600 text-xs font-semibold hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            {t('logout')}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Mobile/Top Header */}
        <header className="sticky top-0 z-30 bg-[#087443] text-white safe-top shadow-sm no-print">
          <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {!isHome && (
                <button
                  onClick={() => navigate(-1)}
                  className="p-1.5 -ml-1.5 rounded-full hover:bg-white/10 active:bg-white/20 lg:hidden"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div className="min-w-0">
                <h1 className="text-[15px] font-bold leading-tight truncate">{orgTitle}</h1>
                <p className="text-[11px] text-emerald-100 leading-tight truncate">
                  {profile?.full_name} • {roleLabels[profile?.role ?? 'member']}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
                className="px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-semibold"
              >
                {lang === 'bn' ? 'EN' : 'বাংলা'}
              </button>
              <button
                onClick={handleRefresh}
                className="p-2 rounded-full hover:bg-white/10"
                title={t('refresh')}
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => navigate('/notifications')}
                className="p-2 rounded-full hover:bg-white/10"
                title={t('notifications')}
              >
                <Bell className="h-4 w-4" />
              </button>
            </div>
          </div>
          {!online && (
            <div className="bg-amber-500 text-white text-xs py-1.5 px-4 flex items-center justify-center gap-2">
              <WifiOff className="h-3.5 w-3.5" />
              {t('offlineBanner')}
            </div>
          )}
          {isReadOnly && (
            <div className="bg-sky-600 text-white text-xs py-1.5 px-4 text-center font-medium">
              {lang === 'bn'
                ? 'প্রিভিউ মোড: আপনি সকল তথ্য দেখতে পারবেন, কিন্তু কোনো পরিবর্তন করতে পারবেন না।'
                : 'Preview Mode: You have read-only access to view all data.'}
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-24 lg:pb-8">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 safe-bottom lg:hidden no-print shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
          <div className="grid grid-cols-5 h-16">
            {mobileTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.to === '/'}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                      isActive ? 'text-[#087443] font-semibold' : 'text-slate-500'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div
                        className={`px-3 py-1 rounded-full transition-colors ${
                          isActive ? 'bg-[#e6f4ec]' : ''
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="truncate max-w-[68px]">{tab.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
