import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function SalaryPage() {
  const { isAdmin } = useAuth();
  const { lang, t, money, date } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: employees = [] } = useQuery({ queryKey: ['employees'], queryFn: () => somitiService.getEmployees() });
  const { data: payments = [] } = useQuery({ queryKey: ['salary-payments'], queryFn: () => somitiService.getSalaryPayments() });

  const [empId, setEmpId] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [bonus, setBonus] = useState('0');
  const [deductions, setDeductions] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empId) return;
    setSubmitting(true);
    try {
      await somitiService.paySalary({
        employee_id: empId,
        salary_month: month,
        bonus: Number(bonus) || 0,
        deductions: Number(deductions) || 0,
      });
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'বেতন প্রদান সম্পন্ন হয়েছে' : 'Salary paid');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <Banknote className="h-5 w-5 text-[#087443]" />
        {t('salary')}
      </h2>

      {isAdmin && (
        <form onSubmit={handlePay} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold">{lang === 'bn' ? 'বেতন প্রদান' : 'Pay Salary'}</h3>
          <select required value={empId} onChange={(e) => setEmpId(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="">{lang === 'bn' ? 'কর্মচারী নির্বাচন করুন' : 'Select employee'}</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.full_name} — {e.designation} ({money(e.base_salary, false)})</option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-11 px-2 rounded-xl border border-slate-200 text-xs" />
            <input type="number" value={bonus} onChange={(e) => setBonus(e.target.value)} placeholder="Bonus" className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
            <input type="number" value={deductions} onChange={(e) => setDeductions(e.target.value)} placeholder="Deduction" className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" disabled={submitting} className="w-full h-11 rounded-xl bg-[#087443] text-white text-sm font-semibold">
            {submitting ? t('loading') : lang === 'bn' ? 'বেতন পরিশোধ করুন' : 'Confirm Salary Payment'}
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100">
        {payments.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">{t('noData')}</p>
        ) : (
          payments.map((p) => (
            <div key={p.id} className="p-4 flex justify-between text-xs tabular-nums">
              <div>
                <p className="font-bold text-slate-900">{p.sh_employees?.full_name} ({p.salary_month})</p>
                <p className="text-slate-500">{date(p.paid_date)} • {p.voucher_no}</p>
              </div>
              <span className="font-bold text-[#087443]">{money(p.net_amount)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
