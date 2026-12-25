import { supabase } from '@/lib/supabase/client';
import { calculateLoan, calculateDpsMaturity, makeIdempotencyKey } from '@/lib/calculations/finance';
import type {
  Announcement,
  Branch,
  CashTransaction,
  Category,
  ChartOfAccount,
  CollectionItem,
  DpsAccount,
  DpsScheme,
  Employee,
  JournalEntry,
  Loan,
  LoanInstallment,
  Member,
  NotificationItem,
  SalaryPayment,
  SavingsTransaction,
  ShareTransaction,
} from '@/types/database';

const todayIso = () => new Date().toISOString().slice(0, 10);
const monthStartIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export const somitiService = {
  // Branches
  async getBranches(): Promise<Branch[]> {
    const { data, error } = await supabase
      .from('sh_branches')
      .select('*')
      .order('code');
    if (error) throw error;
    return (data ?? []) as Branch[];
  },

  async createBranch(orgId: string, payload: { name_bn: string; name_en: string; code: string; address?: string }) {
    const { data, error } = await supabase
      .from('sh_branches')
      .insert({ org_id: orgId, ...payload })
      .select()
      .single();
    if (error) throw error;
    return data as Branch;
  },

  // Members
  async getMembers(search?: string, status?: string): Promise<Member[]> {
    let q = supabase
      .from('sh_members')
      .select('*, sh_branches(name_bn, name_en)')
      .order('created_at', { ascending: false });
    if (status && status !== 'all') q = q.eq('status', status);
    const { data, error } = await q;
    if (error) throw error;
    let rows = (data ?? []) as Member[];
    if (search && search.trim()) {
      const s = search.trim().toLowerCase();
      rows = rows.filter(
        (m) =>
          m.full_name.toLowerCase().includes(s) ||
          m.member_code.toLowerCase().includes(s) ||
          m.phone.toLowerCase().includes(s)
      );
    }
    return rows;
  },

  async getMemberById(id: string): Promise<Member | null> {
    const { data, error } = await supabase
      .from('sh_members')
      .select('*, sh_branches(name_bn, name_en)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as Member | null;
  },

  async registerMember(
    orgId: string,
    payload: {
      full_name: string;
      father_or_spouse?: string;
      phone: string;
      email?: string;
      nid?: string;
      address?: string;
      branch_id?: string;
      joining_date?: string;
      initial_deposit?: number;
      member_code?: string;
    }
  ): Promise<Member> {
    const code =
      payload.member_code?.trim() ||
      `100${Math.floor(10 + Math.random() * 89)}-${Math.floor(1 + Math.random() * 9)}`;
    const { data, error } = await supabase
      .from('sh_members')
      .insert({
        org_id: orgId,
        branch_id: payload.branch_id || null,
        member_code: code,
        full_name: payload.full_name,
        father_or_spouse: payload.father_or_spouse || null,
        phone: payload.phone,
        email: payload.email || null,
        nid: payload.nid || null,
        address: payload.address || null,
        joining_date: payload.joining_date || todayIso(),
        status: 'active',
      })
      .select()
      .single();
    if (error) throw error;

    const member = data as Member;
    await supabase.from('sh_savings_accounts').insert({
      org_id: orgId,
      member_id: member.id,
      account_no: `SAV-${member.member_code}`,
      account_type: 'general',
      balance: 0,
    });

    if (payload.initial_deposit && payload.initial_deposit > 0) {
      await this.recordCollection({
        member_id: member.id,
        collection_type: 'general_savings',
        amount: payload.initial_deposit,
        collection_date: payload.joining_date || todayIso(),
        description: 'প্রাথমিক সঞ্চয় জমা',
      });
    }
    return member;
  },

  async updateMemberStatus(id: string, status: Member['status']) {
    const { error } = await supabase.from('sh_members').update({ status }).eq('id', id);
    if (error) throw error;
  },

  async reviewMemberRegistration(memberId: string, decision: 'approve' | 'decline') {
    const { data, error } = await supabase.rpc('sh_review_member_registration', {
      p_member_id: memberId,
      p_decision: decision,
    });
    if (error) throw error;
    return data;
  },

  async deleteMember(memberId: string) {
    const { error } = await supabase.from('sh_members').delete().eq('id', memberId);
    if (error) throw error;
  },

  async getMemberUserRole(userId: string): Promise<string | null> {
    const { data, error } = await supabase
      .from('sh_profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data?.role ?? null;
  },

  async setMemberRole(memberId: string, role: 'admin' | 'viewer' | 'member') {
    const { data, error } = await supabase.rpc('sh_set_member_role', {
      p_member_id: memberId,
      p_role: role,
    });
    if (error) throw error;
    return data;
  },

  async adminResetMemberPassword(memberId: string, newPassword: string) {
    const { data, error } = await supabase.rpc('sh_admin_reset_member_password', {
      p_member_id: memberId,
      p_new_password: newPassword,
    });
    if (error) throw error;
    return data;
  },

  // Savings Transactions
  async getSavingsTransactions(memberId?: string): Promise<SavingsTransaction[]> {
    let q = supabase
      .from('sh_savings_transactions')
      .select('*, sh_members(full_name, member_code)')
      .order('tx_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (memberId) q = q.eq('member_id', memberId);
    const { data, error } = await q.limit(200);
    if (error) throw error;
    return (data ?? []) as SavingsTransaction[];
  },

  async withdrawSavings(params: {
    member_id: string;
    amount: number;
    tx_date?: string;
    payment_method?: 'cash' | 'bank' | 'mobile_banking';
    description?: string;
  }) {
    const { data, error } = await supabase.rpc('sh_withdraw_savings', {
      p_member_id: params.member_id,
      p_amount: params.amount,
      p_tx_date: params.tx_date || todayIso(),
      p_payment_method: params.payment_method || 'cash',
      p_description: params.description || null,
      p_idempotency_key: makeIdempotencyKey('wd'),
    });
    if (error) throw error;
    return data;
  },

  // Collections
  async getCollections(dateFrom?: string, dateTo?: string): Promise<CollectionItem[]> {
    let q = supabase
      .from('sh_collection_items')
      .select('*, sh_members(full_name, member_code, branch_id)')
      .order('collection_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (dateFrom) q = q.gte('collection_date', dateFrom);
    if (dateTo) q = q.lte('collection_date', dateTo);
    const { data, error } = await q.limit(300);
    if (error) throw error;
    return (data ?? []) as CollectionItem[];
  },

  async recordCollection(params: {
    member_id: string;
    collection_type: CollectionItem['collection_type'];
    amount: number;
    collection_date?: string;
    payment_method?: 'cash' | 'bank' | 'mobile_banking';
    description?: string;
    dps_account_id?: string;
    loan_id?: string;
    share_count?: number;
  }) {
    const { data, error } = await supabase.rpc('sh_record_collection', {
      p_member_id: params.member_id,
      p_collection_type: params.collection_type,
      p_amount: params.amount,
      p_collection_date: params.collection_date || todayIso(),
      p_payment_method: params.payment_method || 'cash',
      p_description: params.description || null,
      p_dps_account_id: params.dps_account_id || null,
      p_loan_id: params.loan_id || null,
      p_share_count: params.share_count || null,
      p_idempotency_key: makeIdempotencyKey('col'),
    });
    if (error) throw error;
    return data as { ok: boolean; id: string; receipt_no: string; duplicate?: boolean };
  },

  // Loans
  async getLoans(memberId?: string): Promise<Loan[]> {
    let q = supabase
      .from('sh_loans')
      .select('*, sh_members(full_name, member_code, phone)')
      .order('created_at', { ascending: false });
    if (memberId) q = q.eq('member_id', memberId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Loan[];
  },

  async getLoanInstallments(loanId?: string): Promise<LoanInstallment[]> {
    let q = supabase
      .from('sh_loan_installments')
      .select('*')
      .order('due_date', { ascending: true });
    if (loanId) q = q.eq('loan_id', loanId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as LoanInstallment[];
  },

  async applyLoan(
    orgId: string,
    payload: {
      member_id: string;
      branch_id?: string | null;
      loan_type: Loan['loan_type'];
      principal_amount: number;
      interest_rate: number;
      interest_method: Loan['interest_method'];
      duration_months: number;
      installment_frequency: Loan['installment_frequency'];
      guarantor_name?: string;
      guarantor_phone?: string;
      purpose?: string;
    }
  ) {
    const calc = calculateLoan({
      principal: payload.principal_amount,
      annualInterestRate: payload.interest_rate,
      durationMonths: payload.duration_months,
      method: payload.interest_method,
      frequency: payload.installment_frequency,
    });
    const loanNo = `LN-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`;
    const { data, error } = await supabase
      .from('sh_loans')
      .insert({
        org_id: orgId,
        member_id: payload.member_id,
        branch_id: payload.branch_id || null,
        loan_no: loanNo,
        loan_type: payload.loan_type,
        principal_amount: payload.principal_amount,
        interest_rate: payload.interest_rate,
        interest_method: payload.interest_method,
        duration_months: payload.duration_months,
        installment_frequency: payload.installment_frequency,
        installment_count: calc.installmentCount,
        total_interest: calc.totalInterest,
        total_payable: calc.totalPayable,
        installment_amount: calc.installmentAmount,
        outstanding_balance: calc.totalPayable,
        status: 'pending',
        guarantor_name: payload.guarantor_name || null,
        guarantor_phone: payload.guarantor_phone || null,
        purpose: payload.purpose || null,
      })
      .select()
      .single();
    if (error) throw error;
    return data as Loan;
  },

  async approveAndDisburseLoan(loanId: string, paymentMethod: 'cash' | 'bank' = 'cash') {
    const { data, error } = await supabase.rpc('sh_approve_disburse_loan', {
      p_loan_id: loanId,
      p_disbursed_date: todayIso(),
      p_payment_method: paymentMethod,
    });
    if (error) throw error;
    return data;
  },

  async rejectLoan(loanId: string) {
    const { error } = await supabase.from('sh_loans').update({ status: 'rejected' }).eq('id', loanId);
    if (error) throw error;
  },

  // DPS & FDR
  async getDpsSchemes(): Promise<DpsScheme[]> {
    const { data, error } = await supabase.from('sh_dps_schemes').select('*').order('scheme_type');
    if (error) throw error;
    return (data ?? []) as DpsScheme[];
  },

  async getDpsAccounts(memberId?: string): Promise<DpsAccount[]> {
    let q = supabase
      .from('sh_dps_accounts')
      .select('*, sh_members(full_name, member_code), sh_dps_schemes(name_bn, name_en)')
      .order('created_at', { ascending: false });
    if (memberId) q = q.eq('member_id', memberId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as DpsAccount[];
  },

  async createDpsAccount(
    orgId: string,
    payload: {
      member_id: string;
      scheme_id?: string | null;
      account_type: 'dps' | 'fdr';
      monthly_amount: number;
      duration_months: number;
      interest_rate: number;
    }
  ) {
    const calc = calculateDpsMaturity({
      type: payload.account_type,
      amount: payload.monthly_amount,
      durationMonths: payload.duration_months,
      annualInterestRate: payload.interest_rate,
    });
    const start = new Date();
    const maturity = new Date(start);
    maturity.setMonth(maturity.getMonth() + payload.duration_months);
    const accNo = `${payload.account_type.toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`;
    const { data, error } = await supabase
      .from('sh_dps_accounts')
      .insert({
        org_id: orgId,
        member_id: payload.member_id,
        scheme_id: payload.scheme_id || null,
        account_no: accNo,
        account_type: payload.account_type,
        monthly_amount: payload.monthly_amount,
        duration_months: payload.duration_months,
        interest_rate: payload.interest_rate,
        total_deposited: 0,
        expected_maturity_amount: calc.maturityAmount,
        start_date: start.toISOString().slice(0, 10),
        maturity_date: maturity.toISOString().slice(0, 10),
        status: 'active',
      })
      .select()
      .single();
    if (error) throw error;
    return data as DpsAccount;
  },

  // Shares
  async getShareTransactions(memberId?: string): Promise<ShareTransaction[]> {
    let q = supabase
      .from('sh_share_transactions')
      .select('*, sh_members(full_name, member_code)')
      .order('tx_date', { ascending: false });
    if (memberId) q = q.eq('member_id', memberId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as ShareTransaction[];
  },

  async getDpsTransactions(dpsAccountId: string) {
    const { data, error } = await supabase
      .from('sh_dps_transactions')
      .select('*')
      .eq('dps_account_id', dpsAccountId)
      .order('tx_date', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Array<{
      id: string;
      tx_date: string;
      amount: number;
      balance_after: number;
      description: string | null;
    }>;
  },

  async getLoanRepayments(loanId: string) {
    const { data, error } = await supabase
      .from('sh_loan_repayments')
      .select('*')
      .eq('loan_id', loanId)
      .order('payment_date', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Array<{
      id: string;
      payment_date: string;
      amount: number;
      receipt_no: string;
      description: string | null;
    }>;
  },

  // Accounting & Cash Transactions
  async getChartOfAccounts(): Promise<ChartOfAccount[]> {
    const { data, error } = await supabase.from('sh_chart_of_accounts').select('*').order('code');
    if (error) throw error;
    return (data ?? []) as ChartOfAccount[];
  },

  async getJournalEntries(): Promise<JournalEntry[]> {
    const { data, error } = await supabase
      .from('sh_journal_entries')
      .select('*')
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data ?? []) as JournalEntry[];
  },

  async reverseJournalEntry(entryId: string, reason: string) {
    const { data, error } = await supabase.rpc('sh_reverse_journal_entry', {
      p_journal_entry_id: entryId,
      p_reason: reason,
    });
    if (error) throw error;
    return data;
  },

  async getCategories(catType?: 'income' | 'expense'): Promise<Category[]> {
    let q = supabase.from('sh_categories').select('*').eq('is_active', true);
    if (catType) q = q.eq('cat_type', catType);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Category[];
  },

  async getCashTransactions(txType?: 'income' | 'expense'): Promise<CashTransaction[]> {
    let q = supabase
      .from('sh_cash_transactions')
      .select('*, sh_categories(name_bn, name_en)')
      .order('tx_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (txType) q = q.eq('tx_type', txType);
    const { data, error } = await q.limit(200);
    if (error) throw error;
    return (data ?? []) as CashTransaction[];
  },

  async recordCashTransaction(params: {
    tx_type: 'income' | 'expense';
    amount: number;
    description: string;
    category_id?: string | null;
    tx_date?: string;
    payment_method?: 'cash' | 'bank' | 'mobile_banking';
    branch_id?: string | null;
  }) {
    const { data, error } = await supabase.rpc('sh_record_cash_tx', {
      p_tx_type: params.tx_type,
      p_amount: params.amount,
      p_description: params.description,
      p_category_id: params.category_id || null,
      p_tx_date: params.tx_date || todayIso(),
      p_payment_method: params.payment_method || 'cash',
      p_branch_id: params.branch_id || null,
      p_idempotency_key: makeIdempotencyKey(params.tx_type),
    });
    if (error) throw error;
    return data;
  },

  // Employees & Salary
  async getEmployees(): Promise<Employee[]> {
    const { data, error } = await supabase.from('sh_employees').select('*').order('full_name');
    if (error) throw error;
    return (data ?? []) as Employee[];
  },

  async addEmployee(orgId: string, payload: Omit<Employee, 'id' | 'status'>) {
    const { data, error } = await supabase
      .from('sh_employees')
      .insert({ org_id: orgId, ...payload, status: 'active' })
      .select()
      .single();
    if (error) throw error;
    return data as Employee;
  },

  async getSalaryPayments(): Promise<SalaryPayment[]> {
    const { data, error } = await supabase
      .from('sh_salary_payments')
      .select('*, sh_employees(full_name, designation)')
      .order('paid_date', { ascending: false });
    if (error) throw error;
    return (data ?? []) as SalaryPayment[];
  },

  async paySalary(params: {
    employee_id: string;
    salary_month: string;
    bonus?: number;
    deductions?: number;
    payment_method?: 'cash' | 'bank';
    notes?: string;
  }) {
    const { data, error } = await supabase.rpc('sh_pay_salary', {
      p_employee_id: params.employee_id,
      p_salary_month: params.salary_month,
      p_bonus: params.bonus || 0,
      p_deductions: params.deductions || 0,
      p_payment_method: params.payment_method || 'cash',
      p_paid_date: todayIso(),
      p_notes: params.notes || null,
    });
    if (error) throw error;
    return data;
  },

  // Announcements & Notifications
  async getAnnouncements(): Promise<Announcement[]> {
    const { data, error } = await supabase
      .from('sh_announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Announcement[];
  },

  async createAnnouncement(orgId: string, payload: { title: string; body: string; category: Announcement['category'] }) {
    const { data, error } = await supabase
      .from('sh_announcements')
      .insert({ org_id: orgId, ...payload, is_published: true })
      .select()
      .single();
    if (error) throw error;
    return data as Announcement;
  },

  async getNotifications(): Promise<NotificationItem[]> {
    const { data, error } = await supabase
      .from('sh_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []) as NotificationItem[];
  },

  async markNotificationRead(id: string) {
    await supabase.from('sh_notifications').update({ is_read: true }).eq('id', id);
  },

  // Live Dashboard Aggregation directly from Supabase records
  async getDashboardSummary() {
    const today = todayIso();
    const monthStart = monthStartIso();

    const [
      membersRes,
      loansRes,
      collectionsRes,
      cashTxRes,
      coaRes,
      installmentsRes,
      savingsTxRes,
    ] = await Promise.all([
      supabase.from('sh_members').select('*'),
      supabase.from('sh_loans').select('*'),
      supabase.from('sh_collection_items').select('*').gte('collection_date', monthStart),
      supabase.from('sh_cash_transactions').select('*').gte('tx_date', monthStart),
      supabase.from('sh_chart_of_accounts').select('*'),
      supabase.from('sh_loan_installments').select('*').lt('due_date', today).neq('status', 'paid'),
      supabase.from('sh_savings_transactions').select('*').eq('tx_type', 'withdrawal').gte('tx_date', monthStart),
    ]);

    const members = (membersRes.data ?? []) as Member[];
    const loans = (loansRes.data ?? []) as Loan[];
    const collections = (collectionsRes.data ?? []) as CollectionItem[];
    const cashTx = (cashTxRes.data ?? []) as CashTransaction[];
    const coa = (coaRes.data ?? []) as ChartOfAccount[];
    const overdueInstallments = (installmentsRes.data ?? []) as LoanInstallment[];
    const withdrawals = (savingsTxRes.data ?? []) as SavingsTransaction[];

    const activeMembers = members.filter((m) => m.status === 'active');
    const totalSavings = members.reduce((s, m) => s + Number(m.savings_balance || 0), 0);
    const totalShare = members.reduce((s, m) => s + Number(m.share_balance || 0), 0);

    const activeLoans = loans.filter((l) => l.status === 'disbursed');
    const totalLoanOutstanding = activeLoans.reduce((s, l) => s + Number(l.outstanding_balance || 0), 0);
    const totalLoanDisbursed = loans
      .filter((l) => l.status === 'disbursed' || l.status === 'completed')
      .reduce((s, l) => s + Number(l.principal_amount || 0), 0);

    const cashAccount = coa.find((a) => a.system_key === 'cash');
    const bankAccount = coa.find((a) => a.system_key === 'bank');
    const cashInHand = Number(cashAccount?.balance ?? 0);
    const bankBalance = Number(bankAccount?.balance ?? 0);

    const todayCol = collections.filter((c) => c.collection_date === today);
    const sumCol = (arr: CollectionItem[], types?: string[]) =>
      arr
        .filter((c) => !types || types.includes(c.collection_type))
        .reduce((s, c) => s + Number(c.amount || 0), 0);

    const todayIncome = cashTx.filter((t) => t.tx_type === 'income' && t.tx_date === today).reduce((s, t) => s + Number(t.amount), 0);
    const todayExpense = cashTx.filter((t) => t.tx_type === 'expense' && t.tx_date === today).reduce((s, t) => s + Number(t.amount), 0);
    const monthIncome = cashTx.filter((t) => t.tx_type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const monthExpense = cashTx.filter((t) => t.tx_type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

    const todayWithdrawal = withdrawals.filter((w) => w.tx_date === today).reduce((s, w) => s + Number(w.amount), 0);
    const monthWithdrawal = withdrawals.reduce((s, w) => s + Number(w.amount), 0);

    const monthDisbursed = loans
      .filter((l) => l.disbursed_date && l.disbursed_date >= monthStart)
      .reduce((s, l) => s + Number(l.principal_amount), 0);
    const todayDisbursed = loans
      .filter((l) => l.disbursed_date === today)
      .reduce((s, l) => s + Number(l.principal_amount), 0);

    // 7-day chart series
    const chart7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const iso = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      const deposit = collections
        .filter((c) => c.collection_date === iso)
        .reduce((s, c) => s + Number(c.amount), 0);
      const expense = cashTx
        .filter((t) => t.tx_type === 'expense' && t.tx_date === iso)
        .reduce((s, t) => s + Number(t.amount), 0);
      return { date: label, deposit, expense };
    });

    // Loan breakdown by type
    const loanByType = (type: Loan['loan_type']) => {
      const list = activeLoans.filter((l) => l.loan_type === type);
      return {
        count: list.length,
        outstanding: list.reduce((s, l) => s + Number(l.outstanding_balance), 0),
      };
    };

    return {
      totalMembers: members.length,
      activeMembersCount: activeMembers.length,
      totalSavings,
      totalShare,
      totalDepositsAll: totalSavings + totalShare,
      cashInHand,
      bankBalance,
      cashAndBank: cashInHand + bankBalance,
      activeLoanCount: activeLoans.length,
      totalLoanOutstanding,
      totalLoanDisbursed,
      overdueCount: overdueInstallments.length,
      overdueAmount: overdueInstallments.reduce((s, i) => s + Number(i.total_due - i.paid_amount), 0),
      loanGeneral: loanByType('general'),
      loanCc: loanByType('cc'),
      loanSpecial: loanByType('special'),
      today: {
        totalCollection: sumCol(todayCol),
        savingsDeposit: sumCol(todayCol, ['general_savings', 'monthly_savings']),
        loanRepayment: sumCol(todayCol, ['loan_installment']),
        shareDeposit: sumCol(todayCol, ['share']),
        loanDisbursed: todayDisbursed,
        withdrawal: todayWithdrawal,
        income: todayIncome,
        expense: todayExpense,
        newMembers: members.filter((m) => m.joining_date === today).length,
      },
      month: {
        totalCollection: sumCol(collections),
        savingsDeposit: sumCol(collections, ['general_savings', 'monthly_savings']),
        loanRepayment: sumCol(collections, ['loan_installment']),
        shareDeposit: sumCol(collections, ['share']),
        loanDisbursed: monthDisbursed,
        withdrawal: monthWithdrawal,
        income: monthIncome,
        expense: monthExpense,
        newMembers: members.filter((m) => m.joining_date >= monthStart).length,
      },
      chart7Days,
      recentCollections: collections.slice(0, 6),
    };
  },
};
