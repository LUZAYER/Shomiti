-- ============================================================================
-- Somiti Hisab (সমিতি হিসাব) — Cooperative Society & Staff Welfare Schema
-- All tables prefixed with `sh_` for safe isolation alongside existing tables.
-- Uses NUMERIC(14,2) for all monetary fields (never floating point).
-- Enforces Row Level Security (RLS) on every table.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organizations
CREATE TABLE IF NOT EXISTS public.sh_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  registration_no TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  logo_url TEXT,
  default_lang TEXT NOT NULL DEFAULT 'bn' CHECK (default_lang IN ('bn', 'en')),
  currency TEXT NOT NULL DEFAULT 'BDT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Branches / Collection Areas
CREATE TABLE IF NOT EXISTS public.sh_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  code TEXT NOT NULL,
  address TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, code)
);

-- 3. Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.sh_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.sh_branches(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('super_admin', 'admin', 'accountant', 'collection_officer', 'employee', 'member')),
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  member_code TEXT,
  avatar_url TEXT,
  preferred_lang TEXT NOT NULL DEFAULT 'bn' CHECK (preferred_lang IN ('bn', 'en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'inactive', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Role Permissions
CREATE TABLE IF NOT EXISTS public.sh_role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'accountant', 'collection_officer', 'employee', 'member')),
  permission TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (role, permission)
);

-- 5. Members
CREATE TABLE IF NOT EXISTS public.sh_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.sh_branches(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  member_code TEXT NOT NULL,
  full_name TEXT NOT NULL,
  father_or_spouse TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  nid TEXT,
  address TEXT,
  photo_url TEXT,
  joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'inactive', 'closed')),
  savings_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  dps_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  fdr_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  share_count INTEGER NOT NULL DEFAULT 0,
  share_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  loan_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, member_code)
);

CREATE INDEX IF NOT EXISTS idx_sh_members_org_status ON public.sh_members(org_id, status);
CREATE INDEX IF NOT EXISTS idx_sh_members_phone ON public.sh_members(org_id, phone);
CREATE INDEX IF NOT EXISTS idx_sh_members_user_id ON public.sh_members(user_id);

-- 6. Chart of Accounts (Double-Entry)
CREATE TABLE IF NOT EXISTS public.sh_chart_of_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability', 'equity', 'income', 'expense')),
  system_key TEXT, -- e.g. 'cash', 'bank', 'member_savings', 'dps_liability', 'fdr_liability', 'share_capital', 'loan_receivable', 'interest_income', 'other_income', 'operating_expense', 'salary_expense'
  balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  is_system BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, code)
);

-- 7. Journal Entries (Immutable once posted)
CREATE TABLE IF NOT EXISTS public.sh_journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  entry_no TEXT NOT NULL,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_type TEXT NOT NULL, -- 'collection', 'withdrawal', 'loan_disbursement', 'loan_repayment', 'dps', 'share', 'income', 'expense', 'salary', 'reversal', 'opening'
  reference_id UUID,
  description TEXT NOT NULL,
  total_debit NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  total_credit NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  is_reversed BOOLEAN NOT NULL DEFAULT false,
  reversed_by_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, entry_no),
  UNIQUE (org_id, idempotency_key),
  CHECK (total_debit = total_credit AND total_debit >= 0)
);

CREATE TABLE IF NOT EXISTS public.sh_journal_entry_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  journal_entry_id UUID NOT NULL REFERENCES public.sh_journal_entries(id) ON DELETE RESTRICT,
  account_id UUID NOT NULL REFERENCES public.sh_chart_of_accounts(id) ON DELETE RESTRICT,
  member_id UUID REFERENCES public.sh_members(id) ON DELETE SET NULL,
  debit NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (debit >= 0),
  credit NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (credit >= 0),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);

CREATE INDEX IF NOT EXISTS idx_sh_jel_entry ON public.sh_journal_entry_lines(journal_entry_id);
CREATE INDEX IF NOT EXISTS idx_sh_jel_account ON public.sh_journal_entry_lines(account_id);

-- 8. Savings Accounts & Transactions
CREATE TABLE IF NOT EXISTS public.sh_savings_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  account_no TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'general' CHECK (account_type IN ('general', 'monthly')),
  balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'frozen')),
  opened_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, account_no)
);

CREATE TABLE IF NOT EXISTS public.sh_savings_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  savings_account_id UUID REFERENCES public.sh_savings_accounts(id) ON DELETE SET NULL,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  receipt_no TEXT NOT NULL,
  tx_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('deposit', 'withdrawal', 'profit', 'adjustment')),
  category TEXT NOT NULL DEFAULT 'general_savings', -- 'general_savings', 'monthly_savings', 'other'
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  balance_after NUMERIC(14,2) NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'mobile_banking')),
  description TEXT,
  collected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, receipt_no),
  UNIQUE (org_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_sh_savings_tx_member ON public.sh_savings_transactions(member_id, tx_date DESC);
CREATE INDEX IF NOT EXISTS idx_sh_savings_tx_org_date ON public.sh_savings_transactions(org_id, tx_date DESC);

-- 9. Daily Collection Sessions & Items
CREATE TABLE IF NOT EXISTS public.sh_collection_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.sh_branches(id) ON DELETE SET NULL,
  officer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  item_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reconciled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sh_collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.sh_collection_sessions(id) ON DELETE SET NULL,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  collection_type TEXT NOT NULL CHECK (collection_type IN ('general_savings', 'monthly_savings', 'dps', 'fdr', 'share', 'loan_installment', 'other')),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  collection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'mobile_banking')),
  receipt_no TEXT NOT NULL,
  description TEXT,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  collected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, receipt_no),
  UNIQUE (org_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_sh_collection_items_date ON public.sh_collection_items(org_id, collection_date DESC);

-- 10. Loans, Installments & Repayments
CREATE TABLE IF NOT EXISTS public.sh_loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.sh_branches(id) ON DELETE SET NULL,
  loan_no TEXT NOT NULL,
  loan_type TEXT NOT NULL DEFAULT 'general' CHECK (loan_type IN ('general', 'cc', 'special', 'emergency')),
  principal_amount NUMERIC(14,2) NOT NULL CHECK (principal_amount > 0),
  interest_rate NUMERIC(6,2) NOT NULL DEFAULT 10.00 CHECK (interest_rate >= 0),
  interest_method TEXT NOT NULL DEFAULT 'flat' CHECK (interest_method IN ('flat', 'reducing')),
  duration_months INTEGER NOT NULL CHECK (duration_months > 0),
  installment_frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (installment_frequency IN ('daily', 'weekly', 'monthly')),
  installment_count INTEGER NOT NULL CHECK (installment_count > 0),
  total_interest NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  total_payable NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  installment_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  paid_principal NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  paid_interest NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  paid_total NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  outstanding_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'disbursed', 'completed', 'rejected')),
  application_date DATE NOT NULL DEFAULT CURRENT_DATE,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  disbursed_date DATE,
  completed_date DATE,
  guarantor_name TEXT,
  guarantor_phone TEXT,
  guarantor_nid TEXT,
  purpose TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, loan_no)
);

CREATE INDEX IF NOT EXISTS idx_sh_loans_org_status ON public.sh_loans(org_id, status);
CREATE INDEX IF NOT EXISTS idx_sh_loans_member ON public.sh_loans(member_id);

CREATE TABLE IF NOT EXISTS public.sh_loan_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  loan_id UUID NOT NULL REFERENCES public.sh_loans(id) ON DELETE CASCADE,
  installment_no INTEGER NOT NULL,
  due_date DATE NOT NULL,
  principal_due NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  interest_due NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  total_due NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  late_fee NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'overdue')),
  paid_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (loan_id, installment_no)
);

CREATE INDEX IF NOT EXISTS idx_sh_loan_inst_due ON public.sh_loan_installments(org_id, due_date, status);

CREATE TABLE IF NOT EXISTS public.sh_loan_repayments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  loan_id UUID NOT NULL REFERENCES public.sh_loans(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  installment_id UUID REFERENCES public.sh_loan_installments(id) ON DELETE SET NULL,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  receipt_no TEXT NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  principal_component NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  interest_component NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  late_fee NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'mobile_banking')),
  description TEXT,
  collected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, receipt_no),
  UNIQUE (org_id, idempotency_key)
);

-- 11. DPS & FDR Schemes / Accounts / Installments
CREATE TABLE IF NOT EXISTS public.sh_dps_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  scheme_type TEXT NOT NULL DEFAULT 'dps' CHECK (scheme_type IN ('dps', 'fdr')),
  monthly_deposit NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  duration_months INTEGER NOT NULL CHECK (duration_months > 0),
  interest_rate NUMERIC(6,2) NOT NULL DEFAULT 8.50,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sh_dps_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  scheme_id UUID REFERENCES public.sh_dps_schemes(id) ON DELETE SET NULL,
  account_no TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'dps' CHECK (account_type IN ('dps', 'fdr')),
  monthly_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  duration_months INTEGER NOT NULL CHECK (duration_months > 0),
  interest_rate NUMERIC(6,2) NOT NULL DEFAULT 8.50,
  total_deposited NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  expected_maturity_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  maturity_date DATE NOT NULL,
  installments_paid INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'matured', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, account_no)
);

CREATE TABLE IF NOT EXISTS public.sh_dps_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  dps_account_id UUID NOT NULL REFERENCES public.sh_dps_accounts(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  receipt_no TEXT NOT NULL,
  tx_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  balance_after NUMERIC(14,2) NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  description TEXT,
  collected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, receipt_no),
  UNIQUE (org_id, idempotency_key)
);

-- 12. Share Transactions
CREATE TABLE IF NOT EXISTS public.sh_share_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.sh_members(id) ON DELETE CASCADE,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  receipt_no TEXT NOT NULL,
  tx_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('purchase', 'withdrawal')),
  share_count INTEGER NOT NULL CHECK (share_count > 0),
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 100.00,
  total_amount NUMERIC(14,2) NOT NULL CHECK (total_amount > 0),
  balance_after NUMERIC(14,2) NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, receipt_no),
  UNIQUE (org_id, idempotency_key)
);

-- 13. Income & Expense Categories and Cash Transactions
CREATE TABLE IF NOT EXISTS public.sh_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  cat_type TEXT NOT NULL CHECK (cat_type IN ('income', 'expense')),
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sh_cash_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.sh_branches(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.sh_categories(id) ON DELETE SET NULL,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('income', 'expense')),
  tx_date DATE NOT NULL DEFAULT CURRENT_DATE,
  voucher_no TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'mobile_banking')),
  description TEXT NOT NULL,
  attachment_url TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, voucher_no),
  UNIQUE (org_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_sh_cash_tx_org_date ON public.sh_cash_transactions(org_id, tx_date DESC);

-- 14. Employees & Salary Payments
CREATE TABLE IF NOT EXISTS public.sh_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.sh_branches(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  nid TEXT,
  joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
  base_salary NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (base_salary >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sh_salary_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.sh_employees(id) ON DELETE CASCADE,
  journal_entry_id UUID REFERENCES public.sh_journal_entries(id) ON DELETE SET NULL,
  salary_month TEXT NOT NULL, -- YYYY-MM
  base_salary NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  bonus NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  deductions NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  net_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  paid_date DATE NOT NULL DEFAULT CURRENT_DATE,
  voucher_no TEXT NOT NULL,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, employee_id, salary_month)
);

-- 15. Announcements & Notifications
CREATE TABLE IF NOT EXISTS public.sh_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'collection', 'loan', 'member', 'notice')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sh_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id UUID REFERENCES public.sh_members(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. Audit Logs & App Settings
CREATE TABLE IF NOT EXISTS public.sh_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sh_app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.sh_organizations(id) ON DELETE CASCADE,
  setting_key TEXT NOT NULL,
  setting_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, setting_key)
);

-- ============================================================================
-- Helper Functions for Authorization (SECURITY DEFINER)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.sh_current_org_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT org_id FROM public.sh_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.sh_current_role()
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.sh_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.sh_is_staff()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(role IN ('super_admin', 'admin', 'accountant', 'collection_officer', 'employee'), false)
  FROM public.sh_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.sh_is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(role IN ('super_admin', 'admin'), false)
  FROM public.sh_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.sh_current_member_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id FROM public.sh_members WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Helper: get COA account id by system_key
CREATE OR REPLACE FUNCTION public.sh_get_coa_id(p_org_id UUID, p_key TEXT)
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id FROM public.sh_chart_of_accounts WHERE org_id = p_org_id AND system_key = p_key LIMIT 1;
$$;

-- ============================================================================
-- Atomic Financial RPC Functions
-- ============================================================================

-- Generate receipt/voucher number
CREATE OR REPLACE FUNCTION public.sh_next_code(p_prefix TEXT)
RETURNS TEXT
LANGUAGE sql VOLATILE
AS $$
  SELECT p_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));
$$;

-- 1. Record Daily Collection (atomic, idempotent, double-entry)
CREATE OR REPLACE FUNCTION public.sh_record_collection(
  p_member_id UUID,
  p_collection_type TEXT,
  p_amount NUMERIC,
  p_collection_date DATE DEFAULT CURRENT_DATE,
  p_payment_method TEXT DEFAULT 'cash',
  p_description TEXT DEFAULT NULL,
  p_dps_account_id UUID DEFAULT NULL,
  p_loan_id UUID DEFAULT NULL,
  p_share_count INTEGER DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_org_id UUID;
  v_user_id UUID := auth.uid();
  v_member public.sh_members%ROWTYPE;
  v_existing public.sh_collection_items%ROWTYPE;
  v_receipt TEXT;
  v_entry_no TEXT;
  v_je_id UUID;
  v_debit_coa UUID;
  v_credit_coa UUID;
  v_new_balance NUMERIC(14,2);
  v_sav_acc_id UUID;
  v_item_id UUID;
  v_desc TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.sh_is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff access required';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;

  v_org_id := public.sh_current_org_id();

  -- Idempotency check
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.sh_collection_items
    WHERE org_id = v_org_id AND idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object('ok', true, 'duplicate', true, 'id', v_existing.id, 'receipt_no', v_existing.receipt_no);
    END IF;
  END IF;

  SELECT * INTO v_member FROM public.sh_members WHERE id = p_member_id AND org_id = v_org_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  v_receipt := public.sh_next_code('RC');
  v_entry_no := public.sh_next_code('JE');
  v_desc := COALESCE(p_description, p_collection_type || ' - ' || v_member.full_name);

  -- Choose debit account (cash or bank)
  IF p_payment_method = 'bank' THEN
    v_debit_coa := public.sh_get_coa_id(v_org_id, 'bank');
  ELSE
    v_debit_coa := public.sh_get_coa_id(v_org_id, 'cash');
  END IF;

  -- Choose credit account
  v_credit_coa := CASE p_collection_type
    WHEN 'general_savings' THEN public.sh_get_coa_id(v_org_id, 'member_savings')
    WHEN 'monthly_savings' THEN public.sh_get_coa_id(v_org_id, 'member_savings')
    WHEN 'dps' THEN public.sh_get_coa_id(v_org_id, 'dps_liability')
    WHEN 'fdr' THEN public.sh_get_coa_id(v_org_id, 'fdr_liability')
    WHEN 'share' THEN public.sh_get_coa_id(v_org_id, 'share_capital')
    WHEN 'loan_installment' THEN public.sh_get_coa_id(v_org_id, 'loan_receivable')
    ELSE public.sh_get_coa_id(v_org_id, 'other_income')
  END;

  -- Post balanced journal entry
  INSERT INTO public.sh_journal_entries (org_id, entry_no, entry_date, reference_type, description, total_debit, total_credit, idempotency_key, created_by)
  VALUES (v_org_id, v_entry_no, p_collection_date, 'collection', v_desc, p_amount, p_amount, p_idempotency_key, v_user_id)
  RETURNING id INTO v_je_id;

  INSERT INTO public.sh_journal_entry_lines (org_id, journal_entry_id, account_id, member_id, debit, credit, description)
  VALUES
    (v_org_id, v_je_id, v_debit_coa, p_member_id, p_amount, 0, v_desc),
    (v_org_id, v_je_id, v_credit_coa, p_member_id, 0, p_amount, v_desc);

  -- Update COA cached balances
  UPDATE public.sh_chart_of_accounts SET balance = balance + p_amount WHERE id = v_debit_coa;
  UPDATE public.sh_chart_of_accounts SET balance = balance + p_amount WHERE id = v_credit_coa;

  -- Update sub-ledger according to collection_type
  IF p_collection_type IN ('general_savings', 'monthly_savings') THEN
    SELECT id INTO v_sav_acc_id FROM public.sh_savings_accounts WHERE member_id = p_member_id AND org_id = v_org_id LIMIT 1;
    IF v_sav_acc_id IS NULL THEN
      INSERT INTO public.sh_savings_accounts (org_id, member_id, account_no, account_type, balance)
      VALUES (v_org_id, p_member_id, 'SAV-' || v_member.member_code, 'general', 0)
      RETURNING id INTO v_sav_acc_id;
    END IF;
    v_new_balance := v_member.savings_balance + p_amount;
    UPDATE public.sh_members SET savings_balance = v_new_balance, updated_at = now() WHERE id = p_member_id;
    UPDATE public.sh_savings_accounts SET balance = balance + p_amount, updated_at = now() WHERE id = v_sav_acc_id;
    INSERT INTO public.sh_savings_transactions (org_id, member_id, savings_account_id, journal_entry_id, receipt_no, tx_date, tx_type, category, amount, balance_after, payment_method, description, collected_by, idempotency_key)
    VALUES (v_org_id, p_member_id, v_sav_acc_id, v_je_id, v_receipt, p_collection_date, 'deposit', p_collection_type, p_amount, v_new_balance, p_payment_method, v_desc, v_user_id, p_idempotency_key);

  ELSIF p_collection_type IN ('dps', 'fdr') THEN
    IF p_dps_account_id IS NOT NULL THEN
      UPDATE public.sh_dps_accounts
      SET total_deposited = total_deposited + p_amount,
          installments_paid = installments_paid + 1,
          updated_at = now()
      WHERE id = p_dps_account_id AND org_id = v_org_id
      RETURNING total_deposited INTO v_new_balance;

      INSERT INTO public.sh_dps_transactions (org_id, dps_account_id, member_id, journal_entry_id, receipt_no, tx_date, amount, balance_after, payment_method, description, collected_by, idempotency_key)
      VALUES (v_org_id, p_dps_account_id, p_member_id, v_je_id, v_receipt, p_collection_date, p_amount, v_new_balance, p_payment_method, v_desc, v_user_id, p_idempotency_key);
    END IF;
    IF p_collection_type = 'dps' THEN
      UPDATE public.sh_members SET dps_balance = dps_balance + p_amount, updated_at = now() WHERE id = p_member_id;
    ELSE
      UPDATE public.sh_members SET fdr_balance = fdr_balance + p_amount, updated_at = now() WHERE id = p_member_id;
    END IF;

  ELSIF p_collection_type = 'share' THEN
    v_new_balance := v_member.share_balance + p_amount;
    UPDATE public.sh_members
    SET share_count = share_count + COALESCE(p_share_count, GREATEST(1, floor(p_amount / 100)::int)),
        share_balance = v_new_balance,
        updated_at = now()
    WHERE id = p_member_id;
    INSERT INTO public.sh_share_transactions (org_id, member_id, journal_entry_id, receipt_no, tx_date, tx_type, share_count, unit_price, total_amount, balance_after, payment_method, description, created_by, idempotency_key)
    VALUES (v_org_id, p_member_id, v_je_id, v_receipt, p_collection_date, 'purchase', COALESCE(p_share_count, GREATEST(1, floor(p_amount / 100)::int)), p_amount / GREATEST(1, COALESCE(p_share_count, GREATEST(1, floor(p_amount / 100)::int))), p_amount, v_new_balance, p_payment_method, v_desc, v_user_id, p_idempotency_key);

  ELSIF p_collection_type = 'loan_installment' AND p_loan_id IS NOT NULL THEN
    PERFORM public.sh_apply_loan_repayment_internal(v_org_id, p_loan_id, p_member_id, p_amount, p_collection_date, p_payment_method, v_receipt, v_je_id, v_desc, v_user_id, p_idempotency_key);
  END IF;

  INSERT INTO public.sh_collection_items (org_id, member_id, collection_type, amount, collection_date, payment_method, receipt_no, description, journal_entry_id, collected_by, idempotency_key)
  VALUES (v_org_id, p_member_id, p_collection_type, p_amount, p_collection_date, p_payment_method, v_receipt, v_desc, v_je_id, v_user_id, p_idempotency_key)
  RETURNING id INTO v_item_id;

  -- Log audit
  INSERT INTO public.sh_audit_logs (org_id, actor_id, action, entity_type, entity_id, details)
  VALUES (v_org_id, v_user_id, 'collection.recorded', 'collection_item', v_item_id, jsonb_build_object('amount', p_amount, 'type', p_collection_type, 'receipt_no', v_receipt));

  -- Notify member if linked to user
  IF v_member.user_id IS NOT NULL THEN
    INSERT INTO public.sh_notifications (org_id, user_id, member_id, category, title, message)
    VALUES (v_org_id, v_member.user_id, p_member_id, 'payment', 'পেমেন্ট নিশ্চিতকরণ', v_desc || ' — ৳' || p_amount::text || ' (রসিদ: ' || v_receipt || ')');
  END IF;

  RETURN jsonb_build_object('ok', true, 'id', v_item_id, 'receipt_no', v_receipt, 'journal_entry_id', v_je_id);
END;
$$;

-- Internal loan repayment helper
CREATE OR REPLACE FUNCTION public.sh_apply_loan_repayment_internal(
  p_org_id UUID,
  p_loan_id UUID,
  p_member_id UUID,
  p_amount NUMERIC,
  p_payment_date DATE,
  p_payment_method TEXT,
  p_receipt TEXT,
  p_je_id UUID,
  p_desc TEXT,
  p_user_id UUID,
  p_idempotency_key TEXT
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_loan public.sh_loans%ROWTYPE;
  v_remaining NUMERIC(14,2) := p_amount;
  v_inst RECORD;
  v_pay_inst NUMERIC(14,2);
  v_new_outstanding NUMERIC(14,2);
BEGIN
  SELECT * INTO v_loan FROM public.sh_loans WHERE id = p_loan_id AND org_id = p_org_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Loan not found';
  END IF;

  -- Apply across oldest unpaid/partial installments
  FOR v_inst IN
    SELECT * FROM public.sh_loan_installments
    WHERE loan_id = p_loan_id AND status IN ('unpaid', 'partial', 'overdue')
    ORDER BY installment_no ASC
  LOOP
    EXIT WHEN v_remaining <= 0;
    v_pay_inst := LEAST(v_remaining, (v_inst.total_due - v_inst.paid_amount));
    IF v_pay_inst > 0 THEN
      UPDATE public.sh_loan_installments
      SET paid_amount = paid_amount + v_pay_inst,
          status = CASE WHEN paid_amount + v_pay_inst >= total_due THEN 'paid' ELSE 'partial' END,
          paid_date = CASE WHEN paid_amount + v_pay_inst >= total_due THEN p_payment_date ELSE paid_date END
      WHERE id = v_inst.id;
      v_remaining := v_remaining - v_pay_inst;
    END IF;
  END LOOP;

  v_new_outstanding := GREATEST(0, v_loan.outstanding_balance - p_amount);

  UPDATE public.sh_loans
  SET paid_total = paid_total + p_amount,
      outstanding_balance = v_new_outstanding,
      status = CASE WHEN v_new_outstanding = 0 THEN 'completed' ELSE status END,
      completed_date = CASE WHEN v_new_outstanding = 0 THEN p_payment_date ELSE completed_date END,
      updated_at = now()
  WHERE id = p_loan_id;

  UPDATE public.sh_members
  SET loan_balance = GREATEST(0, loan_balance - p_amount), updated_at = now()
  WHERE id = p_member_id;

  INSERT INTO public.sh_loan_repayments (org_id, loan_id, member_id, journal_entry_id, receipt_no, payment_date, amount, payment_method, description, collected_by, idempotency_key)
  VALUES (p_org_id, p_loan_id, p_member_id, p_je_id, p_receipt, p_payment_date, p_amount, p_payment_method, p_desc, p_user_id, p_idempotency_key);
END;
$$;

-- 2. Withdraw Savings (atomic, validates balance, double-entry)
CREATE OR REPLACE FUNCTION public.sh_withdraw_savings(
  p_member_id UUID,
  p_amount NUMERIC,
  p_tx_date DATE DEFAULT CURRENT_DATE,
  p_payment_method TEXT DEFAULT 'cash',
  p_description TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_org_id UUID := public.sh_current_org_id();
  v_user_id UUID := auth.uid();
  v_member public.sh_members%ROWTYPE;
  v_sav_acc_id UUID;
  v_receipt TEXT := public.sh_next_code('WD');
  v_entry_no TEXT := public.sh_next_code('JE');
  v_je_id UUID;
  v_debit_coa UUID;
  v_credit_coa UUID;
  v_new_balance NUMERIC(14,2);
  v_desc TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.sh_is_staff() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be positive';
  END IF;

  SELECT * INTO v_member FROM public.sh_members WHERE id = p_member_id AND org_id = v_org_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;
  IF v_member.savings_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient savings balance';
  END IF;

  v_desc := COALESCE(p_description, 'সঞ্চয় উত্তোলন - ' || v_member.full_name);
  v_debit_coa := public.sh_get_coa_id(v_org_id, 'member_savings');
  v_credit_coa := CASE WHEN p_payment_method = 'bank' THEN public.sh_get_coa_id(v_org_id, 'bank') ELSE public.sh_get_coa_id(v_org_id, 'cash') END;

  INSERT INTO public.sh_journal_entries (org_id, entry_no, entry_date, reference_type, description, total_debit, total_credit, idempotency_key, created_by)
  VALUES (v_org_id, v_entry_no, p_tx_date, 'withdrawal', v_desc, p_amount, p_amount, p_idempotency_key, v_user_id)
  RETURNING id INTO v_je_id;

  INSERT INTO public.sh_journal_entry_lines (org_id, journal_entry_id, account_id, member_id, debit, credit, description)
  VALUES
    (v_org_id, v_je_id, v_debit_coa, p_member_id, p_amount, 0, v_desc),
    (v_org_id, v_je_id, v_credit_coa, p_member_id, 0, p_amount, v_desc);

  UPDATE public.sh_chart_of_accounts SET balance = balance - p_amount WHERE id = v_debit_coa;
  UPDATE public.sh_chart_of_accounts SET balance = balance - p_amount WHERE id = v_credit_coa;

  v_new_balance := v_member.savings_balance - p_amount;
  UPDATE public.sh_members SET savings_balance = v_new_balance, updated_at = now() WHERE id = p_member_id;

  SELECT id INTO v_sav_acc_id FROM public.sh_savings_accounts WHERE member_id = p_member_id AND org_id = v_org_id LIMIT 1;
  IF v_sav_acc_id IS NOT NULL THEN
    UPDATE public.sh_savings_accounts SET balance = GREATEST(0, balance - p_amount), updated_at = now() WHERE id = v_sav_acc_id;
  END IF;

  INSERT INTO public.sh_savings_transactions (org_id, member_id, savings_account_id, journal_entry_id, receipt_no, tx_date, tx_type, category, amount, balance_after, payment_method, description, collected_by, idempotency_key)
  VALUES (v_org_id, p_member_id, v_sav_acc_id, v_je_id, v_receipt, p_tx_date, 'withdrawal', 'general_savings', p_amount, v_new_balance, p_payment_method, v_desc, v_user_id, p_idempotency_key);

  INSERT INTO public.sh_audit_logs (org_id, actor_id, action, entity_type, entity_id, details)
  VALUES (v_org_id, v_user_id, 'savings.withdrawn', 'member', p_member_id, jsonb_build_object('amount', p_amount, 'receipt_no', v_receipt));

  RETURN jsonb_build_object('ok', true, 'receipt_no', v_receipt, 'new_balance', v_new_balance);
END;
$$;

-- 3. Approve & Disburse Loan (generates schedule + balanced journal entry)
CREATE OR REPLACE FUNCTION public.sh_approve_disburse_loan(
  p_loan_id UUID,
  p_disbursed_date DATE DEFAULT CURRENT_DATE,
  p_payment_method TEXT DEFAULT 'cash'
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_org_id UUID := public.sh_current_org_id();
  v_user_id UUID := auth.uid();
  v_loan public.sh_loans%ROWTYPE;
  v_je_id UUID;
  v_entry_no TEXT := public.sh_next_code('JE');
  v_debit_coa UUID;
  v_credit_coa UUID;
  v_i INTEGER;
  v_due_date DATE;
  v_p_per NUMERIC(14,2);
  v_i_per NUMERIC(14,2);
  v_inst_amt NUMERIC(14,2);
  v_desc TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.sh_is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  SELECT * INTO v_loan FROM public.sh_loans WHERE id = p_loan_id AND org_id = v_org_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Loan not found';
  END IF;
  IF v_loan.status NOT IN ('pending', 'approved') THEN
    RAISE EXCEPTION 'Loan cannot be disbursed from status %', v_loan.status;
  END IF;

  v_desc := 'লোন বিতরণ - ' || v_loan.loan_no;
  v_debit_coa := public.sh_get_coa_id(v_org_id, 'loan_receivable');
  v_credit_coa := CASE WHEN p_payment_method = 'bank' THEN public.sh_get_coa_id(v_org_id, 'bank') ELSE public.sh_get_coa_id(v_org_id, 'cash') END;

  INSERT INTO public.sh_journal_entries (org_id, entry_no, entry_date, reference_type, reference_id, description, total_debit, total_credit, created_by)
  VALUES (v_org_id, v_entry_no, p_disbursed_date, 'loan_disbursement', p_loan_id, v_desc, v_loan.principal_amount, v_loan.principal_amount, v_user_id)
  RETURNING id INTO v_je_id;

  INSERT INTO public.sh_journal_entry_lines (org_id, journal_entry_id, account_id, member_id, debit, credit, description)
  VALUES
    (v_org_id, v_je_id, v_debit_coa, v_loan.member_id, v_loan.principal_amount, 0, v_desc),
    (v_org_id, v_je_id, v_credit_coa, v_loan.member_id, 0, v_loan.principal_amount, v_desc);

  UPDATE public.sh_chart_of_accounts SET balance = balance + v_loan.principal_amount WHERE id = v_debit_coa;
  UPDATE public.sh_chart_of_accounts SET balance = balance - v_loan.principal_amount WHERE id = v_credit_coa;

  -- Generate installment schedule
  DELETE FROM public.sh_loan_installments WHERE loan_id = p_loan_id;
  v_p_per := round(v_loan.principal_amount / v_loan.installment_count, 2);
  v_i_per := round(v_loan.total_interest / v_loan.installment_count, 2);
  v_inst_amt := v_p_per + v_i_per;

  FOR v_i IN 1..v_loan.installment_count LOOP
    v_due_date := CASE v_loan.installment_frequency
      WHEN 'daily' THEN p_disbursed_date + v_i
      WHEN 'weekly' THEN p_disbursed_date + (v_i * 7)
      ELSE (p_disbursed_date + (v_i || ' months')::interval)::date
    END;
    INSERT INTO public.sh_loan_installments (org_id, loan_id, installment_no, due_date, principal_due, interest_due, total_due, status)
    VALUES (v_org_id, p_loan_id, v_i, v_due_date, v_p_per, v_i_per, v_inst_amt, 'unpaid');
  END LOOP;

  UPDATE public.sh_loans
  SET status = 'disbursed',
      approved_at = COALESCE(approved_at, now()),
      approved_by = COALESCE(approved_by, v_user_id),
      disbursed_date = p_disbursed_date,
      outstanding_balance = total_payable,
      updated_at = now()
  WHERE id = p_loan_id;

  UPDATE public.sh_members
  SET loan_balance = loan_balance + v_loan.total_payable, updated_at = now()
  WHERE id = v_loan.member_id;

  INSERT INTO public.sh_audit_logs (org_id, actor_id, action, entity_type, entity_id, details)
  VALUES (v_org_id, v_user_id, 'loan.disbursed', 'loan', p_loan_id, jsonb_build_object('loan_no', v_loan.loan_no, 'principal', v_loan.principal_amount));

  RETURN jsonb_build_object('ok', true, 'loan_no', v_loan.loan_no, 'installments_created', v_loan.installment_count);
END;
$$;

-- 4. Record Income or Expense (atomic, double-entry)
CREATE OR REPLACE FUNCTION public.sh_record_cash_tx(
  p_tx_type TEXT,
  p_amount NUMERIC,
  p_description TEXT,
  p_category_id UUID DEFAULT NULL,
  p_tx_date DATE DEFAULT CURRENT_DATE,
  p_payment_method TEXT DEFAULT 'cash',
  p_branch_id UUID DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_org_id UUID := public.sh_current_org_id();
  v_user_id UUID := auth.uid();
  v_voucher TEXT := public.sh_next_code(CASE WHEN p_tx_type = 'income' THEN 'INC' ELSE 'EXP' END);
  v_entry_no TEXT := public.sh_next_code('JE');
  v_je_id UUID;
  v_debit_coa UUID;
  v_credit_coa UUID;
  v_cash_coa UUID;
  v_tx_id UUID;
BEGIN
  IF v_user_id IS NULL OR NOT public.sh_is_staff() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be positive';
  END IF;

  v_cash_coa := CASE WHEN p_payment_method = 'bank' THEN public.sh_get_coa_id(v_org_id, 'bank') ELSE public.sh_get_coa_id(v_org_id, 'cash') END;

  IF p_tx_type = 'income' THEN
    v_debit_coa := v_cash_coa;
    v_credit_coa := public.sh_get_coa_id(v_org_id, 'other_income');
  ELSE
    v_debit_coa := public.sh_get_coa_id(v_org_id, 'operating_expense');
    v_credit_coa := v_cash_coa;
  END IF;

  INSERT INTO public.sh_journal_entries (org_id, entry_no, entry_date, reference_type, description, total_debit, total_credit, idempotency_key, created_by)
  VALUES (v_org_id, v_entry_no, p_tx_date, p_tx_type, p_description, p_amount, p_amount, p_idempotency_key, v_user_id)
  RETURNING id INTO v_je_id;

  INSERT INTO public.sh_journal_entry_lines (org_id, journal_entry_id, account_id, debit, credit, description)
  VALUES
    (v_org_id, v_je_id, v_debit_coa, p_amount, 0, p_description),
    (v_org_id, v_je_id, v_credit_coa, 0, p_amount, p_description);

  IF p_tx_type = 'income' THEN
    UPDATE public.sh_chart_of_accounts SET balance = balance + p_amount WHERE id = v_debit_coa;
    UPDATE public.sh_chart_of_accounts SET balance = balance + p_amount WHERE id = v_credit_coa;
  ELSE
    UPDATE public.sh_chart_of_accounts SET balance = balance + p_amount WHERE id = v_debit_coa;
    UPDATE public.sh_chart_of_accounts SET balance = balance - p_amount WHERE id = v_credit_coa;
  END IF;

  INSERT INTO public.sh_cash_transactions (org_id, branch_id, category_id, journal_entry_id, tx_type, tx_date, voucher_no, amount, payment_method, description, created_by, idempotency_key)
  VALUES (v_org_id, p_branch_id, p_category_id, v_je_id, p_tx_type, p_tx_date, v_voucher, p_amount, p_payment_method, p_description, v_user_id, p_idempotency_key)
  RETURNING id INTO v_tx_id;

  INSERT INTO public.sh_audit_logs (org_id, actor_id, action, entity_type, entity_id, details)
  VALUES (v_org_id, v_user_id, p_tx_type || '.recorded', 'cash_transaction', v_tx_id, jsonb_build_object('voucher', v_voucher, 'amount', p_amount));

  RETURN jsonb_build_object('ok', true, 'id', v_tx_id, 'voucher_no', v_voucher);
END;
$$;

-- 5. Pay Employee Salary (atomic, double-entry)
CREATE OR REPLACE FUNCTION public.sh_pay_salary(
  p_employee_id UUID,
  p_salary_month TEXT,
  p_bonus NUMERIC DEFAULT 0,
  p_deductions NUMERIC DEFAULT 0,
  p_payment_method TEXT DEFAULT 'cash',
  p_paid_date DATE DEFAULT CURRENT_DATE,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_org_id UUID := public.sh_current_org_id();
  v_user_id UUID := auth.uid();
  v_emp public.sh_employees%ROWTYPE;
  v_net NUMERIC(14,2);
  v_voucher TEXT := public.sh_next_code('SAL');
  v_entry_no TEXT := public.sh_next_code('JE');
  v_je_id UUID;
  v_debit_coa UUID;
  v_credit_coa UUID;
  v_sal_id UUID;
  v_desc TEXT;
BEGIN
  IF v_user_id IS NULL OR NOT public.sh_is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  SELECT * INTO v_emp FROM public.sh_employees WHERE id = p_employee_id AND org_id = v_org_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Employee not found';
  END IF;

  v_net := GREATEST(0, v_emp.base_salary + COALESCE(p_bonus, 0) - COALESCE(p_deductions, 0));
  v_desc := 'বেতন প্রদান: ' || v_emp.full_name || ' (' || p_salary_month || ')';
  v_debit_coa := public.sh_get_coa_id(v_org_id, 'salary_expense');
  v_credit_coa := CASE WHEN p_payment_method = 'bank' THEN public.sh_get_coa_id(v_org_id, 'bank') ELSE public.sh_get_coa_id(v_org_id, 'cash') END;

  INSERT INTO public.sh_journal_entries (org_id, entry_no, entry_date, reference_type, description, total_debit, total_credit, created_by)
  VALUES (v_org_id, v_entry_no, p_paid_date, 'salary', v_desc, v_net, v_net, v_user_id)
  RETURNING id INTO v_je_id;

  INSERT INTO public.sh_journal_entry_lines (org_id, journal_entry_id, account_id, debit, credit, description)
  VALUES
    (v_org_id, v_je_id, v_debit_coa, v_net, 0, v_desc),
    (v_org_id, v_je_id, v_credit_coa, 0, v_net, v_desc);

  UPDATE public.sh_chart_of_accounts SET balance = balance + v_net WHERE id = v_debit_coa;
  UPDATE public.sh_chart_of_accounts SET balance = balance - v_net WHERE id = v_credit_coa;

  INSERT INTO public.sh_salary_payments (org_id, employee_id, journal_entry_id, salary_month, base_salary, bonus, deductions, net_amount, payment_method, paid_date, voucher_no, notes, created_by)
  VALUES (v_org_id, p_employee_id, v_je_id, p_salary_month, v_emp.base_salary, COALESCE(p_bonus, 0), COALESCE(p_deductions, 0), v_net, p_payment_method, p_paid_date, v_voucher, p_notes, v_user_id)
  RETURNING id INTO v_sal_id;

  RETURN jsonb_build_object('ok', true, 'id', v_sal_id, 'voucher_no', v_voucher, 'net_amount', v_net);
END;
$$;

-- 6. Reverse Journal Entry (immutable accounting corrections)
CREATE OR REPLACE FUNCTION public.sh_reverse_journal_entry(
  p_journal_entry_id UUID,
  p_reason TEXT DEFAULT 'Reversal entry'
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_org_id UUID := public.sh_current_org_id();
  v_user_id UUID := auth.uid();
  v_orig public.sh_journal_entries%ROWTYPE;
  v_rev_id UUID;
  v_entry_no TEXT := public.sh_next_code('REV');
  v_line RECORD;
BEGIN
  IF v_user_id IS NULL OR NOT public.sh_is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  SELECT * INTO v_orig FROM public.sh_journal_entries WHERE id = p_journal_entry_id AND org_id = v_org_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Journal entry not found';
  END IF;
  IF v_orig.is_reversed THEN
    RAISE EXCEPTION 'Journal entry is already reversed';
  END IF;

  INSERT INTO public.sh_journal_entries (org_id, entry_no, entry_date, reference_type, reference_id, description, total_debit, total_credit, created_by)
  VALUES (v_org_id, v_entry_no, CURRENT_DATE, 'reversal', p_journal_entry_id, 'REV: ' || v_orig.entry_no || ' — ' || p_reason, v_orig.total_debit, v_orig.total_credit, v_user_id)
  RETURNING id INTO v_rev_id;

  FOR v_line IN SELECT * FROM public.sh_journal_entry_lines WHERE journal_entry_id = p_journal_entry_id LOOP
    INSERT INTO public.sh_journal_entry_lines (org_id, journal_entry_id, account_id, member_id, debit, credit, description)
    VALUES (v_org_id, v_rev_id, v_line.account_id, v_line.member_id, v_line.credit, v_line.debit, 'REV: ' || COALESCE(v_line.description, ''));
  END LOOP;

  UPDATE public.sh_journal_entries SET is_reversed = true, reversed_by_id = v_rev_id WHERE id = p_journal_entry_id;

  INSERT INTO public.sh_audit_logs (org_id, actor_id, action, entity_type, entity_id, details)
  VALUES (v_org_id, v_user_id, 'journal.reversed', 'journal_entry', p_journal_entry_id, jsonb_build_object('reversal_id', v_rev_id, 'reason', p_reason));

  RETURN jsonb_build_object('ok', true, 'reversal_id', v_rev_id, 'entry_no', v_entry_no);
END;
$$;

-- ============================================================================
-- Enable Row Level Security (RLS) on EVERY sh_* table
-- ============================================================================

ALTER TABLE public.sh_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_chart_of_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_journal_entry_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_savings_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_savings_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_collection_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_loan_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_loan_repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_dps_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_dps_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_dps_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_share_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_cash_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_salary_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sh_app_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "sh_org_read" ON public.sh_organizations FOR SELECT TO authenticated
  USING (id = public.sh_current_org_id());
CREATE POLICY "sh_org_update" ON public.sh_organizations FOR UPDATE TO authenticated
  USING (id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_branches_read" ON public.sh_branches FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id());
CREATE POLICY "sh_branches_write" ON public.sh_branches FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_profiles_self_read" ON public.sh_profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR (org_id = public.sh_current_org_id() AND public.sh_is_staff()));
CREATE POLICY "sh_profiles_self_update" ON public.sh_profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR (org_id = public.sh_current_org_id() AND public.sh_is_admin()));

CREATE POLICY "sh_role_perm_read" ON public.sh_role_permissions FOR SELECT TO authenticated USING (true);

CREATE POLICY "sh_members_read" ON public.sh_members FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR user_id = auth.uid()));
CREATE POLICY "sh_members_write" ON public.sh_members FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_staff());

CREATE POLICY "sh_coa_read" ON public.sh_chart_of_accounts FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff());
CREATE POLICY "sh_coa_write" ON public.sh_chart_of_accounts FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_je_read" ON public.sh_journal_entries FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff());
CREATE POLICY "sh_jel_read" ON public.sh_journal_entry_lines FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff());

CREATE POLICY "sh_savings_acc_read" ON public.sh_savings_accounts FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));
CREATE POLICY "sh_savings_tx_read" ON public.sh_savings_transactions FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));

CREATE POLICY "sh_col_sess_all" ON public.sh_collection_sessions FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_staff());
CREATE POLICY "sh_col_item_read" ON public.sh_collection_items FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));

CREATE POLICY "sh_loans_read" ON public.sh_loans FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));
CREATE POLICY "sh_loans_insert" ON public.sh_loans FOR INSERT TO authenticated
  WITH CHECK (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));
CREATE POLICY "sh_loans_update" ON public.sh_loans FOR UPDATE TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_loan_inst_read" ON public.sh_loan_installments FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR loan_id IN (SELECT id FROM public.sh_loans WHERE member_id = public.sh_current_member_id())));
CREATE POLICY "sh_loan_rep_read" ON public.sh_loan_repayments FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));

CREATE POLICY "sh_dps_schemes_read" ON public.sh_dps_schemes FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id());
CREATE POLICY "sh_dps_schemes_write" ON public.sh_dps_schemes FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_dps_acc_read" ON public.sh_dps_accounts FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));
CREATE POLICY "sh_dps_acc_write" ON public.sh_dps_accounts FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_staff());
CREATE POLICY "sh_dps_tx_read" ON public.sh_dps_transactions FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));

CREATE POLICY "sh_share_tx_read" ON public.sh_share_transactions FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (public.sh_is_staff() OR member_id = public.sh_current_member_id()));

CREATE POLICY "sh_categories_read" ON public.sh_categories FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id());
CREATE POLICY "sh_categories_write" ON public.sh_categories FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_cash_tx_read" ON public.sh_cash_transactions FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff());

CREATE POLICY "sh_employees_all" ON public.sh_employees FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_salary_read" ON public.sh_salary_payments FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_staff());

CREATE POLICY "sh_announcements_read" ON public.sh_announcements FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (is_published OR public.sh_is_staff()));
CREATE POLICY "sh_announcements_write" ON public.sh_announcements FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_notifications_read" ON public.sh_notifications FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND (user_id = auth.uid() OR member_id = public.sh_current_member_id() OR public.sh_is_admin()));
CREATE POLICY "sh_notifications_update" ON public.sh_notifications FOR UPDATE TO authenticated
  USING (org_id = public.sh_current_org_id() AND (user_id = auth.uid() OR member_id = public.sh_current_member_id()));

CREATE POLICY "sh_audit_read" ON public.sh_audit_logs FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin());

CREATE POLICY "sh_settings_read" ON public.sh_app_settings FOR SELECT TO authenticated
  USING (org_id = public.sh_current_org_id());
CREATE POLICY "sh_settings_write" ON public.sh_app_settings FOR ALL TO authenticated
  USING (org_id = public.sh_current_org_id() AND public.sh_is_admin())
  WITH CHECK (org_id = public.sh_current_org_id() AND public.sh_is_admin());
