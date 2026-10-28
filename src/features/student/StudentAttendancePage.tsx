import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck, CheckCircle, XCircle, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import type { AttendanceStatus } from '../../types';
import { useTranslation } from 'react-i18next';

export default function StudentAttendancePage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: attendance = [], isLoading } = useQuery({
    queryKey: ['student-attendance', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('attendance_records')
        .select('*, attendance_sessions(session_date, saved_at, groups(name))')
        .eq('student_id', user.id);
      if (error) throw error;
      return ((data as any[]) || []).filter((r: any) => Boolean(r.attendance_sessions?.saved_at));
    },
    enabled: !!user,
  });

  const safeAttendance = attendance ?? [];
  const total = safeAttendance.length;
  const presentCount = safeAttendance.filter((a) => a.status === 'present').length;
  const absentCount = safeAttendance.filter((a) => a.status === 'absent').length;
  const lateCount = safeAttendance.filter((a) => a.status === 'late').length;
  const rate = total > 0 ? Math.round((presentCount / total) * 100) : 0;

  const statusConfig: Record<AttendanceStatus, { label: string; badge: React.ReactNode; icon: React.ReactNode }> = {
    present: {
      label: t('student_pages.attendance.status_present'),
      badge: <Badge variant="success" dot>{t('student_pages.attendance.status_present')}</Badge>,
      icon: <CheckCircle className="h-5 w-5 text-emerald-400" />,
    },
    absent: {
      label: t('student_pages.attendance.status_absent'),
      badge: <Badge variant="danger" dot>{t('student_pages.attendance.status_absent')}</Badge>,
      icon: <XCircle className="h-5 w-5 text-red-400" />,
    },
    late: {
      label: t('student_pages.attendance.status_late'),
      badge: <Badge variant="warning" dot>{t('student_pages.attendance.status_late')}</Badge>,
      icon: <Clock className="h-5 w-5 text-amber-400" />,
    },
  };

  return (
    <AppShell title={t('nav.attendance')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-indigo-400" />
            {t('student_pages.attendance.title')}
          </h1>
          <p className="text-sm text-gray-500">{t('student_pages.attendance.subtitle')}</p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-indigo-400">{rate}%</p>
            <p className="text-xs text-gray-400 mt-1 font-medium">{t('student_pages.attendance.rate')}</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-emerald-400">{presentCount}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium">{t('student_pages.attendance.present')}</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-amber-400">{lateCount}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium">{t('student_pages.attendance.status_late')}</p>
          </Card>
          <Card className="text-center p-4">
            <p className="text-2xl font-bold text-red-400">{absentCount}</p>
            <p className="text-xs text-gray-400 mt-1 font-medium">{t('student_pages.attendance.absent')}</p>
          </Card>
        </div>

        {/* History List */}
        <Card>
          <h3 className="font-semibold text-gray-200 text-sm mb-4">{t('student_pages.attendance.title')}</h3>
          {isLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : safeAttendance.length === 0 ? (
            <p className="text-gray-500 text-center py-8 text-sm">{t('student_pages.attendance.empty')}</p>
          ) : (
            <div className="divide-y divide-gray-800">
              {safeAttendance.map((rec) => {
                const conf = statusConfig[rec.status as AttendanceStatus] || statusConfig.present;
                const sessionDate = rec.attendance_sessions?.session_date || rec.created_at;
                return (
                  <div key={rec.id} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {conf.icon}
                      <div>
                        <p className="text-sm font-medium text-gray-200">
                          {rec.attendance_sessions?.groups?.name || 'Group Section'}
                        </p>
                        <p className="text-xs text-gray-500">{formatDate(sessionDate)}</p>
                      </div>
                    </div>
                    {conf.badge}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
