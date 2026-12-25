export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'accountant'
  | 'collection_officer'
  | 'employee'
  | 'viewer'
  | 'member';

export interface Organization {
  id: string;
  name_bn: string;
  name_en: string;
  slug: string;
  registration_no: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  logo_url: string | null;
  default_lang: 'bn' | 'en';
  currency: string;
}

export interface Branch {
  id: string;
  org_id: string;
  name_bn: string;
  name_en: string;
  code: string;
  address: string | null;
  is_active: boolean;
}

export interface Profile {
  id: string;
  org_id: string;
  branch_id: string | null;
  role: UserRole;
  full_name: string;
  phone: string | null;
  email: string | null;
  member_code: string | null;
  avatar_url: string | null;
  preferred_lang: 'bn' | 'en';
  status: 'pending' | 'active' | 'inactive' | 'suspended';
}

export interface Member {
  id: string;
  org_id: string;
  branch_id: string | null;
  user_id: string | null;
  member_code: string;
  full_name: string;
  father_or_spouse: string | null;
  phone: string;
  email: string | null;
  nid: string | null;
  address: string | null;
  photo_url: string | null;
  joining_date: string;
  status: 'pending' | 'active' | 'inactive' | 'closed';
  savings_balance: number;
  dps_balance: number;
  fdr_balance: number;
  share_count: number;
  share_balance: number;
  loan_balance: number;
  notes: string | null;
  created_at: string;
  sh_branches?: { name_bn: string; name_en: string } | null;
}

export interface SavingsTransaction {
  id: string;
  member_id: string;
  receipt_no: string;
  tx_date: string;
  tx_type: 'deposit' | 'withdrawal' | 'profit' | 'adjustment';
  category: string;
  amount: number;
  balance_after: number;
  payment_method: 'cash' | 'bank' | 'mobile_banking';
  description: string | null;
  created_at: string;
  sh_members?: { full_name: string; member_code: string } | null;
}

export interface CollectionItem {
  id: string;
  member_id: string;
  collection_type:
    | 'general_savings'
    | 'monthly_savings'
    | 'dps'
    | 'fdr'
    | 'share'
    | 'loan_installment'
    | 'other';
  amount: number;
  collection_date: string;
  payment_method: 'cash' | 'bank' | 'mobile_banking';
  receipt_no: string;
  description: string | null;
  created_at: string;
  sh_members?: { full_name: string; member_code: string; branch_id: string | null } | null;
}

export interface Loan {
  id: string;
  org_id: string;
  member_id: string;
  branch_id: string | null;
  loan_no: string;
  loan_type: 'general' | 'cc' | 'special' | 'emergency';
  principal_amount: number;
  interest_rate: number;
  interest_method: 'flat' | 'reducing';
  duration_months: number;
  installment_frequency: 'daily' | 'weekly' | 'monthly';
  installment_count: number;
  total_interest: number;
  total_payable: number;
  installment_amount: number;
  paid_total: number;
  outstanding_balance: number;
  status: 'pending' | 'approved' | 'disbursed' | 'completed' | 'rejected';
  application_date: string;
  disbursed_date: string | null;
  completed_date: string | null;
  guarantor_name: string | null;
  guarantor_phone: string | null;
  purpose: string | null;
  notes: string | null;
  sh_members?: { full_name: string; member_code: string; phone: string } | null;
}

export interface LoanInstallment {
  id: string;
  loan_id: string;
  installment_no: number;
  due_date: string;
  principal_due: number;
  interest_due: number;
  total_due: number;
  paid_amount: number;
  late_fee: number;
  status: 'unpaid' | 'partial' | 'paid' | 'overdue';
  paid_date: string | null;
}

export interface DpsScheme {
  id: string;
  name_bn: string;
  name_en: string;
  scheme_type: 'dps' | 'fdr';
  monthly_deposit: number;
  duration_months: number;
  interest_rate: number;
  is_active: boolean;
}

export interface DpsAccount {
  id: string;
  member_id: string;
  scheme_id: string | null;
  account_no: string;
  account_type: 'dps' | 'fdr';
  monthly_amount: number;
  duration_months: number;
  interest_rate: number;
  total_deposited: number;
  expected_maturity_amount: number;
  start_date: string;
  maturity_date: string;
  installments_paid: number;
  status: 'active' | 'matured' | 'closed';
  sh_members?: { full_name: string; member_code: string } | null;
  sh_dps_schemes?: { name_bn: string; name_en: string } | null;
}

export interface ShareTransaction {
  id: string;
  member_id: string;
  receipt_no: string;
  tx_date: string;
  tx_type: 'purchase' | 'withdrawal';
  share_count: number;
  unit_price: number;
  total_amount: number;
  balance_after: number;
  payment_method: string;
  description: string | null;
  sh_members?: { full_name: string; member_code: string } | null;
}

export interface ChartOfAccount {
  id: string;
  code: string;
  name_bn: string;
  name_en: string;
  account_type: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  system_key: string | null;
  balance: number;
  is_system: boolean;
}

export interface JournalEntry {
  id: string;
  entry_no: string;
  entry_date: string;
  reference_type: string;
  description: string;
  total_debit: number;
  total_credit: number;
  is_reversed: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  cat_type: 'income' | 'expense';
  name_bn: string;
  name_en: string;
  is_active: boolean;
}

export interface CashTransaction {
  id: string;
  tx_type: 'income' | 'expense';
  tx_date: string;
  voucher_no: string;
  amount: number;
  payment_method: 'cash' | 'bank' | 'mobile_banking';
  description: string;
  category_id: string | null;
  sh_categories?: { name_bn: string; name_en: string } | null;
}

export interface Employee {
  id: string;
  full_name: string;
  designation: string;
  phone: string;
  email: string | null;
  joining_date: string;
  base_salary: number;
  status: 'active' | 'inactive';
}

export interface SalaryPayment {
  id: string;
  employee_id: string;
  salary_month: string;
  base_salary: number;
  bonus: number;
  deductions: number;
  net_amount: number;
  payment_method: string;
  paid_date: string;
  voucher_no: string;
  notes: string | null;
  sh_employees?: { full_name: string; designation: string } | null;
}

export interface Announcement {
  id: string;
  category: 'general' | 'collection' | 'loan' | 'member' | 'notice';
  title: string;
  body: string;
  is_published: boolean;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
