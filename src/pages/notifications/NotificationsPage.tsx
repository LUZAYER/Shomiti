import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Megaphone, MessageSquareWarning, Plus } from 'lucide-react';
import { somitiService } from '@/services/somitiService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';

export function NotificationsPage() {
  const { org, isAdmin } = useAuth();
  const { lang, t, date } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: announcements = [] } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => somitiService.getAnnouncements(),
  });
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => somitiService.getNotifications(),
  });

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    try {
      await somitiService.createAnnouncement(org.id, { title, body, category: 'general' });
      setTitle('');
      setBody('');
      setShowForm(false);
      await queryClient.invalidateQueries({ queryKey: ['announcements'] });
      showToast(lang === 'bn' ? 'নোটিশ প্রকাশিত হয়েছে' : 'Announcement published');
    } catch (err: any) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Bell className="h-5 w-5 text-[#087443]" />
          {t('notifications')}
        </h2>
        {isAdmin && (
          <button onClick={() => setShowForm((v) => !v)} className="h-9 px-3 rounded-xl bg-[#087443] text-white text-xs font-semibold flex items-center gap-1">
            <Plus className="h-3.5 w-3.5" /> {lang === 'bn' ? 'নতুন নোটিশ' : 'Publish'}
          </button>
        )}
      </div>

      {/* Honest SMS Gateway status */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
        <MessageSquareWarning className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
        <p>
          {lang === 'bn'
            ? 'SMS গেটওয়ে এখনো কনফিগার করা হয়নি। ইন-অ্যাপ নোটিশ এবং পেমেন্ট অ্যালার্ট সক্রিয় আছে।'
            : 'No external SMS provider is configured yet. In-app notices and payment notifications are active.'}
        </p>
      </div>

      {showForm && (
        <form onSubmit={handlePublish} className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={lang === 'bn' ? 'শিরোনাম' : 'Title'} className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm" />
          <textarea required rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder={lang === 'bn' ? 'বিস্তারিত বার্তা' : 'Message'} className="w-full p-3 rounded-xl border border-slate-200 text-sm" />
          <button type="submit" className="w-full h-10 rounded-xl bg-[#087443] text-white text-xs font-semibold">{t('submit')}</button>
        </form>
      )}

      <div className="space-y-2.5">
        <h3 className="text-xs font-bold text-slate-500 uppercase px-1">{lang === 'bn' ? 'ঘোষণা ও নোটিশ' : 'Announcements'}</h3>
        {announcements.map((a) => (
          <div key={a.id} className="bg-white border border-slate-100 rounded-2xl p-4 space-y-1">
            <div className="flex items-center gap-2 text-[#087443] font-bold text-sm">
              <Megaphone className="h-4 w-4 shrink-0" />
              {a.title}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{a.body}</p>
            <p className="text-[10px] text-slate-400">{date(a.created_at)}</p>
          </div>
        ))}
      </div>

      {notifications.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase px-1">{lang === 'bn' ? 'ব্যক্তিগত নোটিফিকেশন' : 'Your Notifications'}</h3>
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={async () => {
                await somitiService.markNotificationRead(n.id);
                await queryClient.invalidateQueries({ queryKey: ['notifications'] });
              }}
              className={`w-full text-left rounded-2xl p-3.5 border text-xs ${
                n.is_read ? 'bg-white border-slate-100' : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <p className="font-bold text-slate-900">{n.title}</p>
              <p className="text-slate-600 mt-0.5">{n.message}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
