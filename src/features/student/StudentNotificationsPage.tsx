import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import { useTranslation } from 'react-i18next';

const TYPE_COLORS: Record<string, string> = {
  quiz: 'text-purple-400 bg-purple-500/10',
  grade: 'text-amber-400 bg-amber-500/10',
  assignment: 'text-emerald-400 bg-emerald-500/10',
  general: 'text-indigo-400 bg-indigo-500/10',
};

export default function StudentNotificationsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['student-notifications', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
    enabled: !!user,
  });

  const safeNotifications = notifications ?? [];

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-notifications'] });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-notifications'] });
    },
  });

  const unreadCount = safeNotifications.filter((n) => !n.is_read).length;

  return (
    <AppShell title={t('nav.notifications')}>
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">{t('student_pages.notifications.title')}</h1>
            <p className="text-sm text-gray-500">{unreadCount > 0 ? t('student_pages.notifications.unread', { count: unreadCount }) : t('student_pages.notifications.caught_up')}</p>
          </div>
          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" leftIcon={<CheckCheck className="h-4 w-4" />} onClick={() => markAllReadMutation.mutate()} loading={markAllReadMutation.isPending}>
              {t('student_pages.notifications.mark_all_read')}
            </Button>
          )}
        </div>

        {isLoading ? (
          <TableSkeleton rows={4} cols={2} />
        ) : safeNotifications.length === 0 ? (
          <div className="text-center py-16">
            <Bell className="h-12 w-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500">{t('student_pages.notifications.empty')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {safeNotifications.map((notif) => {
              const colorClass = TYPE_COLORS[notif.type] || TYPE_COLORS.general;
              return (
                <button
                  key={notif.id}
                  onClick={() => !notif.is_read && markReadMutation.mutate(notif.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    notif.is_read
                      ? 'bg-gray-900/50 border-gray-800 opacity-60'
                      : 'bg-gray-900 border-indigo-500/30 hover:border-indigo-500/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl ${colorClass} shrink-0 mt-0.5`}>
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-semibold ${notif.is_read ? 'text-gray-400' : 'text-gray-100'}`}>{notif.title}</p>
                        {!notif.is_read && <div className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-1.5" />}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{notif.body}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Badge variant="purple" size="sm">{notif.type}</Badge>
                        <span className="text-xs text-gray-600 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(notif.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
