import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { DAY_NAMES, formatTime } from '../../utils';
import type { Schedule } from '../../types';
import { useTranslation } from 'react-i18next';

export default function StudentSchedulePage() {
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
  });

  const safeSchedules = schedules ?? [];
  const days = [1, 2, 3, 4, 5, 6, 0];

  return (
    <AppShell title={t('nav.schedule')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">{t('student_pages.schedule.title')}</h1>
          <p className="text-sm text-gray-500">{t('student_pages.schedule.subtitle')}</p>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : safeSchedules.length === 0 ? (
          <p className="text-gray-500 text-center py-12">{t('student_pages.schedule.empty')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {days.map((dayIdx) => {
              const daySchedules = safeSchedules.filter((s: Schedule) => s.day_of_week === dayIdx);
              if (daySchedules.length === 0) return null;
              return (
                <Card key={dayIdx} className="space-y-3">
                  <h3 className="font-semibold text-indigo-400 flex items-center gap-2 pb-3 border-b border-gray-800">
                    <Calendar className="h-4 w-4" />
                    {t(`student_pages.schedule.days.${dayIdx}`) || DAY_NAMES[dayIdx]}
                  </h3>
                  {daySchedules.map((sch: any) => (
                    <div key={sch.id} className="p-3 rounded-xl bg-gray-800/50 border border-gray-800">
                      <p className="text-sm font-medium text-gray-200">{sch.groups?.name || 'Class'}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-indigo-400" />
                          {formatTime(sch.start_time)} – {formatTime(sch.end_time)}
                        </span>
                        {sch.room && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-emerald-400" />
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
