import { useQuery } from '@tanstack/react-query';
import { Megaphone, Pin } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import { useTranslation } from 'react-i18next';

export default function StudentAnnouncementsPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['student-announcements-list', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase.from('group_members').select('group_id').eq('student_id', user.id);
      const myGroupIds = memberData?.map((m: any) => m.group_id) || [];

      const audienceFilters = ['all', 'students'];
      
      const { data, error } = await supabase
        .from('announcements')
        .select('*, profiles(full_name)')
        .or(`audience.in.(${audienceFilters.join(',')}),and(audience.eq.group,group_id.in.(${myGroupIds.join(',') || '00000000-0000-0000-0000-000000000000'}))`)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const safeAnnouncements = announcements ?? [];

  return (
    <AppShell title={t('nav.announcements')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">{t('student_pages.announcements.title')}</h1>
          <p className="text-sm text-gray-500">{t('student_pages.announcements.subtitle')}</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeAnnouncements.length === 0 ? (
          <p className="text-gray-500 text-center py-12">{t('student_pages.announcements.empty')}</p>
        ) : (
          <div className="space-y-4">
            {safeAnnouncements.map((ann) => (
              <Card key={ann.id} className={ann.is_pinned ? 'border-indigo-500/40 bg-indigo-950/20' : undefined}>
                <CardHeader
                  title={ann.title}
                  subtitle={`By ${ann.profiles?.full_name || 'Admin'} • ${formatDate(ann.published_at || ann.created_at)}`}
                  icon={<Megaphone className="h-5 w-5" />}
                  action={
                    <div className="flex items-center gap-2">
                      {ann.is_pinned && (
                        <span className="flex items-center gap-1 text-xs text-indigo-400">
                          <Pin className="h-3 w-3 fill-indigo-400" />
                          {t('student_pages.announcements.pinned')}
                        </span>
                      )}
                      <Badge variant="info" size="sm">{ann.audience}</Badge>
                    </div>
                  }
                />
                <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap mt-2">{ann.content}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
