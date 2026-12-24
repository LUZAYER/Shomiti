import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Plus, Phone } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function EmployeesPage() {
  const { org, isAdmin } = useAuth();
  const { lang, t, money, date } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: () => somitiService.getEmployees(),
  });

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    designation: '',
    phone: '',
    email: '',
    joining_date: new Date().toISOString().slice(0, 10),
    base_salary: '',
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    try {
      await somitiService.addEmployee(org.id, {
        ...form,
        email: form.email || null,
        base_salary: Number(form.base_salary),
      });
      await queryClient.invalidateQueries({ queryKey: ['employees'] });
      setShowForm(false);
      setForm({ full_name: '', designation: '', phone: '', email: '', joining_date: new Date().toISOString().slice(0, 10), base_salary: '' });
      showToast(lang === 'bn' ? 'কর্মচারী যোগ হয়েছে' : 'Employee added');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-[#087443]" />
          {t('employees')}
        </h2>
        {isAdmin && (
          <button onClick={() => setShowForm((v) => !v)} className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1">
            <Plus className="h-3.5 w-3.5" /> {lang === 'bn' ? 'নতুন কর্মচারী' : 'Add'}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3">
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder={t('fullName')} className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder={lang === 'bn' ? 'পদবি' : 'Designation'} className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t('phone')} className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" required value={form.base_salary} onChange={(e) => setForm({ ...form, base_salary: e.target.value })} placeholder={lang === 'bn' ? 'মূল বেতন' : 'Base Salary'} className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
            <input type="date" value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" className="w-full h-10 rounded-xl bg-[#087443] text-white text-xs font-semibold">{t('save')}</button>
        </form>
      )}

      <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100">
        {employees.map((emp) => (
          <div key={emp.id} className="p-4 flex items-center justify-between text-sm">
            <div>
              <p className="font-bold text-slate-900">{emp.full_name}</p>
              <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                <span>{emp.designation}</span> • <Phone className="h-3 w-3" /> {emp.phone} • {date(emp.joining_date)}
              </p>
            </div>
            <span className="font-bold text-[#087443] tabular-nums">{money(emp.base_salary, false)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
