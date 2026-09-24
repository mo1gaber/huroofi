import { useQuery } from '@tanstack/react-query';
import { Calendar, ClipboardList, FileText, Brain, Award, Bell, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { StatCard, Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton } from '../../components/ui/Spinner';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import { useTranslation } from 'react-i18next';

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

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
    { icon: FileText, label: t('student_dashboard.quick_links.notes'), to: '/student/assignments', color: 'text-sky-400', bg: 'bg-sky-500/10' },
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
