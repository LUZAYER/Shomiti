import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, PlusCircle, MinusCircle, Download } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { exportToCsv } from '@/lib/export/csv';

export function CashTransactionsPage({ type }: { type: 'income' | 'expense' }) {
  const queryClient = useQueryClient();
  const { lang, t, money, date } = useLanguage();
  const { showToast } = useToast();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', type],
    queryFn: () => somitiService.getCategories(type),
  });

  const { data: list = [], isLoading } = useQuery({
    queryKey: ['cash-tx', type],
    queryFn: () => somitiService.getCashTransactions(type),
  });

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [method, setMethod] = useState<'cash' | 'bank'>('cash');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const total = list.reduce((s, r) => s + Number(r.amount), 0);
  const isIncome = type === 'income';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(amount) <= 0 || !description.trim()) return;
    setSubmitting(true);
    try {
      await somitiService.recordCashTransaction({
        tx_type: type,
        amount: Number(amount),
        description: description.trim(),
        category_id: categoryId || null,
        tx_date: txDate,
        payment_method: method,
      });
      setAmount('');
      setDescription('');
      await queryClient.invalidateQueries();
      showToast(
        lang === 'bn'
          ? isIncome ? 'আয় সংরক্ষিত হয়েছে' : 'খরচ সংরক্ষিত হয়েছে'
          : `${isIncome ? 'Income' : 'Expense'} recorded`
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500">{isIncome ? t('income') : t('expenses')}</p>
          <p className={`text-xl font-bold tabular-nums ${isIncome ? 'text-[#087443]' : 'text-rose-600'}`}>
            {money(total)}
          </p>
        </div>
        <button
          onClick={() =>
            exportToCsv(
              `somiti-${type}.csv`,
              ['Voucher', 'Date', 'Category', 'Description', 'Method', 'Amount'],
              list.map((r) => [
                r.voucher_no,
                r.tx_date,
                r.sh_categories?.name_en || '',
                r.description,
                r.payment_method,
                r.amount,
              ])
            )
          }
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="h-3.5 w-3.5" /> CSV
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          {isIncome ? (
            <PlusCircle className="h-4 w-4 text-[#087443]" />
          ) : (
            <MinusCircle className="h-4 w-4 text-rose-600" />
          )}
          {isIncome
            ? lang === 'bn' ? 'নতুন আয় যোগ করুন' : 'Add Income'
            : lang === 'bn' ? 'নতুন খরচ যোগ করুন' : 'Add Expense'}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">{lang === 'bn' ? 'খাত নির্বাচন' : 'Category'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'bn' ? c.name_bn : c.name_en}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={lang === 'bn' ? 'টাকা (৳)' : 'Amount'}
            className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="date"
            value={txDate}
            onChange={(e) => setTxDate(e.target.value)}
            className="h-11 px-3 rounded-xl border border-slate-200 text-sm"
          />
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as any)}
            className="h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="cash">{lang === 'bn' ? 'নগদ' : 'Cash'}</option>
            <option value="bank">{lang === 'bn' ? 'ব্যাংক' : 'Bank'}</option>
          </select>
        </div>
        <input
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={lang === 'bn' ? 'বিবরণ' : 'Description'}
          className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
        />
        <button
          type="submit"
          disabled={submitting}
          className={`w-full h-11 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 ${
            isIncome ? 'bg-[#087443] hover:bg-[#065c35]' : 'bg-rose-600 hover:bg-rose-700'
          }`}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('save')}
        </button>
      </form>

      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
          </div>
        ) : list.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">{t('noData')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((r) => (
              <div key={r.id} className="px-4 py-3 flex justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{r.description}</p>
                  <p className="text-slate-500">
                    {date(r.tx_date)} • {r.voucher_no} • {lang === 'bn' ? r.sh_categories?.name_bn : r.sh_categories?.name_en}
                  </p>
                </div>
                <span className={`font-bold tabular-nums ${isIncome ? 'text-[#087443]' : 'text-rose-600'}`}>
                  {isIncome ? '+' : '-'} {money(r.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
