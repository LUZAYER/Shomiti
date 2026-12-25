import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/components/ui/Toast';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthPage } from '@/pages/auth/AuthPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { MenuPage } from '@/pages/dashboard/MenuPage';
import { MembersPage } from '@/pages/members/MembersPage';
import { MemberNewPage } from '@/pages/members/MemberNewPage';
import { MemberProfilePage } from '@/pages/members/MemberProfilePage';
import { DailyCollectionPage } from '@/pages/collections/DailyCollectionPage';
import { WithdrawalsPage } from '@/pages/collections/WithdrawalsPage';
import { PassbookPage } from '@/pages/collections/PassbookPage';
import { CollectionSheetPage } from '@/pages/collections/CollectionSheetPage';
import { LoansPage } from '@/pages/loans/LoansPage';
import { SharesPage } from '@/pages/shares/SharesPage';
import { CashTransactionsPage } from '@/pages/accounting/CashTransactionsPage';
import { AccountingPage } from '@/pages/accounting/AccountingPage';
import { CashInHandPage } from '@/pages/accounting/CashInHandPage';
import { EmployeesPage } from '@/pages/employees/EmployeesPage';
import { SalaryPage } from '@/pages/salary/SalaryPage';
import { ReportsPage } from '@/pages/reports/ReportsPage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, isPending, isInactive, signOut, refreshProfile } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f2f7f4] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#087443]" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (isPending || isInactive) {
    return (
      <div className="min-h-screen bg-[#f2f7f4] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
          <img src="/logo.jpeg" alt="Logo" className="h-20 w-20 mx-auto rounded-full object-contain border border-emerald-100" />
          <h2 className="text-lg font-bold text-slate-900">
            {isPending ? 'অনুমোদনের অপেক্ষায় আছে' : 'অ্যাকাউন্ট নিষ্ক্রিয় / প্রত্যাখ্যাত'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isPending
              ? 'আপনার সদস্য নিবন্ধন আবেদন জমা হয়েছে। প্রশাসক অনুমোদন করলে আপনি আপনার অ্যাকাউন্টে প্রবেশ করতে পারবেন।'
              : 'আপনার আবেদনটি প্রত্যাখ্যান করা হয়েছে অথবা অ্যাকাউন্টটি নিষ্ক্রিয় আছে। অনুগ্রহ করে প্রশাসকের সাথে যোগাযোগ করুন।'}
          </p>
          <div className="flex gap-2">
            {isPending && (
              <button
                onClick={() => refreshProfile()}
                className="flex-1 h-10 rounded-xl bg-[#087443] text-white text-xs font-semibold"
              >
                রিফ্রেশ করুন
              </button>
            )}
            <button
              onClick={() => signOut()}
              className="flex-1 h-10 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold"
            >
              লগআউট
            </button>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function HomeSwitch() {
  const { isStaff } = useAuth();
  return isStaff ? <DashboardPage /> : <PassbookPage />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<AuthPage />} />
                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/" element={<HomeSwitch />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/menu" element={<MenuPage />} />
                  <Route path="/members" element={<MembersPage />} />
                  <Route path="/members/new" element={<MemberNewPage />} />
                  <Route path="/members/:id" element={<MemberProfilePage />} />
                  <Route path="/collections" element={<DailyCollectionPage />} />
                  <Route path="/withdrawals" element={<WithdrawalsPage />} />
                  <Route path="/collection-sheet" element={<CollectionSheetPage />} />
                  <Route path="/passbook" element={<PassbookPage />} />
                  <Route path="/loans" element={<LoansPage />} />
                  <Route path="/shares" element={<SharesPage />} />
                  <Route path="/income" element={<CashTransactionsPage type="income" />} />
                  <Route path="/expenses" element={<CashTransactionsPage type="expense" />} />
                  <Route path="/accounting" element={<AccountingPage />} />
                  <Route path="/cash-in-hand" element={<CashInHandPage />} />
                  <Route path="/today-accounts" element={<CashInHandPage />} />
                  <Route path="/cashbook" element={<CashInHandPage />} />
                  <Route path="/employees" element={<EmployeesPage />} />
                  <Route path="/salary" element={<SalaryPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
