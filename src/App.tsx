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
import { DpsPage } from '@/pages/dps/DpsPage';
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
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f2f7f4] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#087443]" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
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
                  <Route path="/dps" element={<DpsPage />} />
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
