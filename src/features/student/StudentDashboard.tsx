import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, ClipboardList, FileText, Brain, Award, Bell, ArrowRight, Clock, MapPin, User, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton } from '../../components/ui/Spinner';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate, formatTime, DAY_NAMES_AR } from '../../utils';
import { useTranslation } from 'react-i18next';

export default function StudentDashboard() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const currentDay = new Date().getDay(); // 0: Sunday ... 6: Saturday
  const todayDayName = DAY_NAMES_AR[currentDay];

  // 1. Fetch today's lectures from student's enrolled groups
  const { data: todaySchedules = [], isLoading: schedulesLoading } = useQuery({
    queryKey: ['student-today-schedules', user?.id, currentDay],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('student_id', user.id);

      const myGroupIds = memberData?.map((m: any) => m.group_id) || [];
      if (myGroupIds.length === 0) return [];

      const { data, error } = await supabase
        .from('schedules')
        .select('*, groups(id, name, classes(name), subjects(name), group_teachers(profiles(full_name)))')
        .in('group_id', myGroupIds)
        .eq('day_of_week', currentDay)
        .order('start_time');

      if (error) throw error;
      return (data as any[]) || [];
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  // Realtime subscription to update student lectures instantly when schedules change
  useEffect(() => {
    const channel = supabase
      .channel('realtime:schedules:student-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, () => {
        queryClient.invalidateQueries({ queryKey: ['student-today-schedules'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Calculate lecture status (Live now, upcoming today, or finished)
  const getLectureStatus = (sch: any) => {
    const now = new Date();
    const [startH, startM] = sch.start_time.split(':').map(Number);
    const [endH, endM] = sch.end_time.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    if (nowMinutes >= startMinutes && nowMinutes <= endMinutes) {
      return { label: '🟢 جارية الآن', badgeVariant: 'success' as const, isNow: true };
    } else if (nowMinutes < startMinutes) {
      return { label: '⏳ قادمة اليوم', badgeVariant: 'purple' as const, isNow: false };
    } else {
      return { label: '✔️ انتهت اليوم', badgeVariant: 'default' as const, isNow: false };
    }
  };

  const { data: assignments = [], isLoading: assignLoading } = useQuery({
    queryKey: ['student-assignments', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase.from('group_members').select('group_id').eq('student_id', user.id);
      const myGroupIds = memberData?.map((m: any) => m.group_id) || [];
      if (myGroupIds.length === 0) return [];

      const { data, error } = await supabase
        .from('assignments')
        .select('*')
        .in('group_id', myGroupIds)
        .order('due_date', { ascending: true })
        .limit(3);
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: announcements = [], isLoading: annLoading } = useQuery({
    queryKey: ['student-announcements', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase.from('group_members').select('group_id').eq('student_id', user.id);
      const myGroupIds = memberData?.map((m: any) => m.group_id) || [];

      // Fetch 'all', 'students', or specific groups
      const audienceFilters = ['all', 'students'];
      
      let query = supabase
        .from('announcements')
        .select('*, profiles(full_name)')
        .or(`audience.in.(${audienceFilters.join(',')}),and(audience.eq.group,group_id.in.(${myGroupIds.join(',') || '00000000-0000-0000-0000-000000000000'}))`)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(3);
        
      const { data, error } = await query;
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const safeAssignments = assignments ?? [];
  const safeAnnouncements = announcements ?? [];

  const quickLinks = [
    { icon: Calendar, label: t('student_dashboard.quick_links.schedule'), to: '/student/schedule', color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    { icon: ClipboardList, label: t('student_dashboard.quick_links.assignments'), to: '/student/assignments', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { icon: Brain, label: t('student_dashboard.quick_links.quizzes'), to: '/student/quizzes', color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { icon: Award, label: t('student_dashboard.quick_links.grades'), to: '/student/grades', color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { icon: FileText, label: t('student_dashboard.quick_links.notes'), to: '/student/notes', color: 'text-sky-400', bg: 'bg-sky-500/10' },
    { icon: Bell, label: t('student_dashboard.quick_links.notifications'), to: '/student/notifications', color: 'text-rose-400', bg: 'bg-rose-500/10' },
  ];

  return (
    <AppShell title={t('nav.dashboard')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex gap-2">
            <span>{t('student_dashboard.welcome')}</span>
            <span>{user?.full_name}</span>
          </h1>
          <p className="text-gray-500 mt-1">{t('student_dashboard.welcome_desc')}</p>
        </div>

        {/* Quick Links Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className="p-4 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 transition-all flex flex-col items-center text-center gap-2 group"
              >
                <div className={`p-3 rounded-xl ${item.bg} ${item.color} group-hover:scale-110 transition-transform`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-gray-300 group-hover:text-white transition-colors">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* ── اليوم: محاضرات اليوم ── */}
        <Card className="border-gray-800 bg-gradient-to-b from-gray-900 via-gray-900/90 to-gray-950">
          <CardHeader
            title={`محاضرات اليوم (${todayDayName})`}
            subtitle="جدول المحاضرات والحصص الدراسية الخاصة بمجموعاتك لهذا اليوم"
            icon={<Calendar className="h-5 w-5 text-indigo-400" />}
            action={
              <Link 
                to="/student/schedule" 
                className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1 ltr:flex-row rtl:flex-row-reverse font-medium"
              >
                عرض الجدول الأسبوعي كامل <ArrowRight className="h-3 w-3 rtl:rotate-180" />
              </Link>
            }
          />

          {schedulesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
              {[...Array(2)].map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : todaySchedules.length === 0 ? (
            <div className="py-10 text-center text-gray-500">
              <Calendar className="h-10 w-10 mx-auto text-gray-600 mb-2 opacity-50" />
              <p className="text-sm font-semibold text-gray-300">لا توجد محاضرات مجدولة لك اليوم ({todayDayName}) ☕</p>
              <p className="text-xs text-gray-500 mt-1">
                استمتع بوقتك أو راجع واجباتك ومذكراتك الدراسية، ويمكنك تصفح جدول باقي أيام الأسبوع.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Link 
                  to="/student/schedule" 
                  className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 px-3.5 py-1.5 rounded-lg border border-gray-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                  <span>جدول الحصص</span>
                </Link>
                <Link 
                  to="/student/notes" 
                  className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 px-3.5 py-1.5 rounded-lg border border-gray-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-400" />
                  <span>المذكرات التعليمية</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
              {todaySchedules.map((sch: any) => {
                const status = getLectureStatus(sch);
                const grp = sch.groups;
                const teacherName = grp?.group_teachers?.[0]?.profiles?.full_name;

                return (
                  <div
                    key={sch.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      status.isNow
                        ? 'border-emerald-500/60 bg-emerald-950/20 shadow-md shadow-emerald-950/30'
                        : 'border-gray-800 bg-gray-800/40 hover:border-gray-700'
                    }`}
                  >
                    <div>
                      {/* Top: Group Name + Live Status */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-bold text-gray-100 text-sm truncate">
                          {grp?.name || 'مجموعة دراسية'}
                        </span>
                        <Badge variant={status.badgeVariant} size="sm">
                          {status.label}
                        </Badge>
                      </div>

                      {/* Badges for Subject / Class */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                        {grp?.subjects?.name && (
                          <span className="text-[11px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-md font-medium">
                            {grp.subjects.name}
                          </span>
                        )}
                        {grp?.classes?.name && (
                          <span className="text-[11px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded-md">
                            {grp.classes.name}
                          </span>
                        )}
                      </div>

                      {/* Time and Location details */}
                      <div className="space-y-1.5 text-xs text-gray-300 font-mono">
                        <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>{formatTime(sch.start_time)} – {formatTime(sch.end_time)}</span>
                        </div>
                        {sch.room && (
                          <div className="flex items-center gap-1.5 text-amber-400">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>القاعة: {sch.room}</span>
                          </div>
                        )}
                        {teacherName && (
                          <div className="flex items-center gap-1.5 text-gray-400 font-sans text-xs">
                            <User className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                            <span>المعلم: {teacherName}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer link to study notes */}
                    <div className="pt-2.5 border-t border-gray-800 flex items-center justify-between text-[11px]">
                      <span className="text-gray-500">حصة دراسية</span>
                      <Link
                        to="/student/notes"
                        className="text-sky-400 hover:text-sky-300 hover:underline flex items-center gap-1 font-sans"
                      >
                        <FileText className="h-3 w-3" />
                        <span>مذكرات المجموعة</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Student QR Code Card */}
        {user?.id && (
          <Card className="flex flex-col items-center justify-center p-6 bg-gradient-to-br from-gray-900 to-black border-gray-800">
            <h3 className="text-lg font-bold text-gray-100 mb-4">{t('student_dashboard.your_qr_code', 'البطاقة الذكية (QR Code)')}</h3>
            <div className="bg-white p-4 rounded-2xl shadow-xl">
              <QRCodeSVG 
                value={user.id} 
                size={180} 
                bgColor={"#ffffff"} 
                fgColor={"#0a0404"} 
                level={"M"} 
                includeMargin={false}
              />
            </div>
            <p className="text-xs text-gray-400 mt-4 text-center">أظهر هذا الرمز للمعلم لتسجيل الحضور<br/>(Please show this to record attendance)</p>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upcoming Assignments */}
          <Card>
            <CardHeader
              title={t('student_dashboard.upcoming_assignments')}
              icon={<ClipboardList className="h-5 w-5" />}
              action={
                <Link to="/student/assignments" className="text-xs text-indigo-400 hover:underline flex items-center gap-1 ltr:flex-row rtl:flex-row-reverse">
                  {t('student_dashboard.view_all')} <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                </Link>
              }
            />
            {assignLoading ? (
              <div className="space-y-3 mt-4">
                {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : safeAssignments.length === 0 ? (
              <p className="text-gray-500 text-center py-6 text-sm">{t('student_dashboard.no_assignments')}</p>
            ) : (
              <div className="space-y-3 mt-4">
                {safeAssignments.map((asg: any) => (
                  <div key={asg.id} className="p-3 rounded-xl bg-gray-800/50 border border-gray-700/60 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-gray-100">{asg.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Due: {formatDate(asg.due_date)}</p>
                    </div>
                    <Badge variant="purple" size="sm">{asg.max_score} pts</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Center Announcements */}
          <Card>
            <CardHeader
              title={t('student_dashboard.recent_announcements')}
              icon={<Bell className="h-5 w-5" />}
              action={
                <Link to="/student/announcements" className="text-xs text-indigo-400 hover:underline flex items-center gap-1 ltr:flex-row rtl:flex-row-reverse">
                  {t('student_dashboard.view_all')} <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                </Link>
              }
            />
            {annLoading ? (
              <div className="space-y-3 mt-4">
                {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : safeAnnouncements.length === 0 ? (
              <p className="text-gray-500 text-center py-6 text-sm">{t('student_dashboard.no_announcements')}</p>
            ) : (
              <div className="space-y-3 mt-4">
                {safeAnnouncements.map((ann: any) => (
                  <div key={ann.id} className="p-3 rounded-xl bg-gray-800/50 border border-gray-700/60">
                    <p className="font-medium text-sm text-gray-100">{ann.title}</p>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{ann.content}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
