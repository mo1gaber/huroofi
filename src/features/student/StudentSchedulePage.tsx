import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { DAY_NAMES, DAY_NAMES_AR, formatTime } from '../../utils';
import type { Schedule } from '../../types';
import { useTranslation } from 'react-i18next';

export default function StudentSchedulePage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ['student-schedule', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data: memberData } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('student_id', user.id);
      
      const myGroupIds = memberData?.map(m => m.group_id) || [];
      if (myGroupIds.length === 0) return [];

      const { data, error } = await supabase
        .from('schedules')
        .select('*, groups(name)')
        .in('group_id', myGroupIds)
        .order('day_of_week')
        .order('start_time');
        
      if (error) throw error;
      return (data as any[]) || [];
    },
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });

  // Realtime subscription for student schedules
  useEffect(() => {
    const channel = supabase
      .channel('realtime:schedules:student')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, () => {
        queryClient.invalidateQueries({ queryKey: ['student-schedule'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const safeSchedules = schedules ?? [];
  const days = [0, 1, 2, 3, 4, 5, 6];

  return (
    <AppShell title={t('nav.schedule')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
            <Calendar className="h-6 w-6 text-indigo-400" />
            <span>{t('student_pages.schedule.title') || 'جدول الحصص الأسبوعي'}</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">{t('student_pages.schedule.subtitle') || 'مواعيد حصصك الدراسية (محدثة تلقائياً عند أي تعديل من الإدارة).'}</p>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : safeSchedules.length === 0 ? (
          <Card className="text-center py-16 text-gray-500">
            <Calendar className="h-10 w-10 mx-auto text-gray-600 mb-2" />
            <p>{t('student_pages.schedule.empty') || 'لا يوجد مواعيد مسجلة لمجموعاتك حالياً.'}</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {days.map((dayIdx) => {
              const daySchedules = safeSchedules.filter((s: Schedule) => s.day_of_week === dayIdx);
              if (daySchedules.length === 0) return null;
              return (
                <Card key={dayIdx} className="space-y-3 border-gray-800">
                  <h3 className="font-semibold text-indigo-400 flex items-center gap-2 pb-3 border-b border-gray-800">
                    <Calendar className="h-4 w-4" />
                    <span>{DAY_NAMES_AR[dayIdx]} ({DAY_NAMES[dayIdx]})</span>
                  </h3>
                  {daySchedules.map((sch: any) => (
                    <div key={sch.id} className="p-3 rounded-xl bg-gray-800/50 border border-gray-800 hover:border-indigo-500/30 transition-all">
                      <p className="text-sm font-semibold text-gray-100">{sch.groups?.name || 'حصة'}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-400 font-mono">
                        <span className="flex items-center gap-1 text-emerald-400 font-medium">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTime(sch.start_time)} – {formatTime(sch.end_time)}
                        </span>
                        {sch.room && (
                          <span className="flex items-center gap-1 text-amber-400">
                            <MapPin className="h-3.5 w-3.5" />
                            {sch.room}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
