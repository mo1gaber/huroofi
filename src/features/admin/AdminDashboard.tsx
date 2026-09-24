import { useQuery } from '@tanstack/react-query';
import {
  Users, GraduationCap, BookOpen, Brain, ClipboardList, FileText, TrendingUp, Activity
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { StatCard, Card, CardHeader } from '../../components/ui/Card';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { formatRelativeTime } from '../../utils';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { useTranslation } from 'react-i18next';

interface DashboardCounts {
  students: number;
  teachers: number;
  groups: number;
  activeQuizzes: number;
}

async function fetchDashboardStats(): Promise<DashboardCounts> {
  try {
    const [students, teachers, groups, quizzes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'teacher'),
      supabase.from('groups').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('quizzes').select('id', { count: 'exact', head: true }).eq('is_published', true),
    ]);
    return {
      students: students.count ?? 0,
      teachers: teachers.count ?? 0,
      groups: groups.count ?? 0,
      activeQuizzes: quizzes.count ?? 0,
    };
  } catch {
    return { students: 0, teachers: 0, groups: 0, activeQuizzes: 0 };
  }
}

async function fetchRecentAnnouncements() {
  try {
    const { data } = await supabase
      .from('announcements')
      .select('*, profiles(full_name, avatar_url)')
      .order('created_at', { ascending: false })
      .limit(5);
    return data ?? [];
  } catch {
    return [];
  }
}

const attendanceTrend = [
  { day: 'Mon', present: 0, absent: 0, late: 0 },
  { day: 'Tue', present: 0, absent: 0, late: 0 },
  { day: 'Wed', present: 0, absent: 0, late: 0 },
  { day: 'Thu', present: 0, absent: 0, late: 0 },
  { day: 'Fri', present: 0, absent: 0, late: 0 },
];

const gradeDistribution = [
  { name: 'A+', value: 0, color: '#10b981' },
  { name: 'A', value: 0, color: '#6366f1' },
  { name: 'B', value: 0, color: '#8b5cf6' },
  { name: 'C', value: 0, color: '#f59e0b' },
  { name: 'D/F', value: 0, color: '#ef4444' },
];

export default function AdminDashboard() {
  const { t } = useTranslation();
  
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchDashboardStats,
  });

  const { data: announcements = [], isLoading: annLoading } = useQuery({
    queryKey: ['admin-announcements-recent'],
    queryFn: fetchRecentAnnouncements,
  });

  return (
    <AppShell title={t('admin.dashboard', 'Admin Dashboard')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2 flex-wrap">
            <span>{t('admin.welcome', 'Welcome to Baiyan Education Dashboard')}</span>
          </h1>
          <p className="text-gray-500 mt-1">{t('admin.subtitle', "Here's what's happening at Baiyan Education today.")}</p>
        </div>

        {statsLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label={t('admin.total_students', 'Total Students')} value={stats?.students ?? 0} icon={<GraduationCap className="h-6 w-6" />} color="indigo" />
            <StatCard label={t('admin.total_teachers', 'Teachers')} value={stats?.teachers ?? 0} icon={<Users className="h-6 w-6" />} color="emerald" />
            <StatCard label={t('admin.active_groups', 'Active Groups')} value={stats?.groups ?? 0} icon={<BookOpen className="h-6 w-6" />} color="violet" />
            <StatCard label={t('admin.active_quizzes', 'Active Quizzes')} value={stats?.activeQuizzes ?? 0} icon={<Brain className="h-6 w-6" />} color="orange" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader title={t('admin.weekly_attendance', 'Weekly Attendance')} subtitle={t('admin.weekly_attendance_desc', "This week's attendance overview")} icon={<Activity className="h-5 w-5" />} />
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={attendanceTrend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="day" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '0.5rem' }} />
                <Area type="monotone" dataKey="present" stroke="#6366f1" fillOpacity={1} fill="url(#presentGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <CardHeader title={t('admin.grade_distribution', 'Grade Distribution')} subtitle={t('admin.grade_dist_desc', 'All groups average')} icon={<TrendingUp className="h-5 w-5" />} />
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={gradeDistribution} innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                  {gradeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '0.5rem' }} />
                <Legend formatter={(value) => <span style={{ color: '#9ca3af', fontSize: '12px' }}>{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Recent Announcements */}
        <Card>
          <CardHeader title={t('admin.recent_announcements', 'Recent Announcements')} subtitle={t('admin.latest_notices', 'Latest notices broadcasted')} icon={<FileText className="h-5 w-5" />} />
          {annLoading ? (
            <p className="text-xs text-gray-500 py-4">{t('common.loading', 'Loading...')}</p>
          ) : announcements.length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">{t('admin.no_recent_announcements', 'No announcements posted yet.')}</p>
          ) : (
            <div className="divide-y divide-gray-800">
              {announcements.map((ann: any) => (
                <div key={ann.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={ann.profiles?.full_name || 'Admin'} src={ann.profiles?.avatar_url} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-gray-200">{ann.title}</p>
                      <p className="text-xs text-gray-500">{ann.profiles?.full_name || 'Admin'} • {formatRelativeTime(ann.created_at)}</p>
                    </div>
                  </div>
                  <Badge variant="purple" size="sm">{ann.audience}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
