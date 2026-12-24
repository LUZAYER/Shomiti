import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Share2, Loader2 } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function SharesPage() {
  const queryClient = useQueryClient();
  const { lang, t, money, num, date } = useLanguage();
  const { showToast } = useToast();

  const { data: members = [] } = useQuery({
    queryKey: ['members'],
    queryFn: () => somitiService.getMembers(),
  });
  const { data: shareTx = [], isLoading } = useQuery({
    queryKey: ['share-tx'],
    queryFn: () => somitiService.getShareTransactions(),
  });

  const [memberId, setMemberId] = useState('');
  const [shareCount, setShareCount] = useState('1');
  const [unitPrice, setUnitPrice] = useState('100');
  const [submitting, setSubmitting] = useState(false);

  const totalCapital = members.reduce((s, m) => s + Number(m.share_balance), 0);
  const totalShares = members.reduce((s, m) => s + Number(m.share_count), 0);

  const handleBuy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) return;
    const count = Math.max(1, Number(shareCount));
    const total = count * Number(unitPrice);
    setSubmitting(true);
    try {
      await somitiService.recordCollection({
        member_id: memberId,
        collection_type: 'share',
        amount: total,
        share_count: count,
        description: `${count} শেয়ার ক্রয়`,
      });
      await queryClient.invalidateQueries();
      showToast(lang === 'bn' ? 'শেয়ার ক্রয় সম্পন্ন হয়েছে' : 'Share purchase recorded');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-slate-100 rounded-2xl p-4">
          <p className="text-xs text-slate-500">{lang === 'bn' ? 'মোট শেয়ার মূলধন' : 'Total Share Capital'}</p>
          <p className="text-lg font-bold text-[#087443] tabular-nums mt-1">{money(totalCapital)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4">
          <p className="text-xs text-slate-500">{lang === 'bn' ? 'মোট শেয়ার সংখ্যা' : 'Total Shares'}</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-1">{num(totalShares)}</p>
        </div>
      </div>

      <form onSubmit={handleBuy} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-2">
          <Share2 className="h-4 w-4 text-[#087443]" />
          {lang === 'bn' ? 'শেয়ার ক্রয়' : 'Purchase Shares'}
        </h3>
        <select required value={memberId} onChange={(e) => setMemberId(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white">
          <option value="">{lang === 'bn' ? 'সদস্য নির্বাচন করুন' : 'Select member'}</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.member_code} — {m.full_name}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-3">
          <input type="number" min="1" value={shareCount} onChange={(e) => setShareCount(e.target.value)} placeholder="Count" className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
          <input type="number" min="1" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Unit Price" className="h-11 px-3 rounded-xl border border-slate-200 text-sm" />
        </div>
        <button type="submit" disabled={submitting} className="w-full h-11 rounded-xl bg-[#087443] text-white text-sm font-semibold">
          {submitting ? t('loading') : `${t('save')} (${money(Number(shareCount) * Number(unitPrice))})`}
        </button>
      </form>

      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm">
          {lang === 'bn' ? 'শেয়ার লেনদেন ইতিহাস' : 'Share History'}
        </div>
        {isLoading ? (
          <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-[#087443]" /></div>
        ) : shareTx.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">{t('noData')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {shareTx.map((tx) => (
              <div key={tx.id} className="px-4 py-3 flex justify-between text-xs tabular-nums">
                <div>
                  <p className="font-bold">{tx.sh_members?.full_name}</p>
                  <p className="text-slate-500">{date(tx.tx_date)} • {num(tx.share_count)} shares</p>
                </div>
                <span className="font-bold text-[#087443]">{money(tx.total_amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
