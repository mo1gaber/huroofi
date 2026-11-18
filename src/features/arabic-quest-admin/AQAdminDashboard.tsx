import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, BookOpen, Trophy, Zap, TrendingUp, Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { supabase } from '../../lib/supabase';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function StatCard({ icon: Icon, label, value, sub, color = '#D8B66C', delay = 0 }: {
  icon: React.ComponentType<any>;
  label: string; value: string | number; sub?: string;
  color?: string; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="card-dark p-5"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs mb-1" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {sub && <p className="text-xs mt-1" style={{ color: '#555' }}>{sub}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${color}18` }}>
          <Icon className="h-5 w-5" color={color} />
        </div>
      </div>
    </motion.div>
  );
}

export default function AQAdminDashboard() {
  const { t } = useTranslation();

  const { data: stats } = useQuery({
    queryKey: ['aq-admin-stats'],
    queryFn: async () => {
      const [studentsRes, bayanRes, externalRes, enrollRes, challengeRes] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student').eq('is_active', true),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student').eq('student_category', 'bayan_center'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student').eq('student_category', 'external'),
        supabase.from('course_enrollments').select('*', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('weekly_challenges').select('*', { count: 'exact', head: true }).eq('is_active', true),
      ]);
      return {
        students: studentsRes.count ?? 0,
        bayan: bayanRes.count ?? 0,
        external: externalRes.count ?? 0,
        enrollments: enrollRes.count ?? 0,
        activeChallenges: challengeRes.count ?? 0,
      };
    },
  });

  const { data: topStudents = [] } = useQuery({
    queryKey: ['aq-top-students'],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name, xp_total, current_streak, student_category')
        .eq('role', 'student')
        .eq('is_active', true)
        .order('xp_total', { ascending: false })
        .limit(5);
      return data ?? [];
    },
  });

  const { data: recentEnrollments = [] } = useQuery({
    queryKey: ['aq-recent-enrollments'],
    queryFn: async () => {
      const { data } = await supabase
        .from('course_enrollments')
        .select('*, profiles(full_name, student_category), courses(title_zh)')
        .order('enrolled_at', { ascending: false })
        .limit(6);
      return data ?? [];
    },
  });

  const chartData = [
    { name: '百言学员', value: stats?.bayan ?? 0, color: '#D8B66C' },
    { name: '独立学员', value: stats?.external ?? 0, color: '#777' },
  ];

  return (
    <AppShell title="Arabic Quest 管理中心">
      <div className="space-y-6">
        {/* Page heading */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold" style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}>
            管理中心
          </h1>
          <p className="text-sm mt-1" style={{ color: '#777' }}>
            Arabic Quest · 百言教育
          </p>
        </motion.div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="活跃学员" value={stats?.students ?? '—'} delay={0.05} />
          <StatCard icon={Crown} label="百言学员" value={stats?.bayan ?? '—'} color="#D8B66C" delay={0.1} />
          <StatCard icon={BookOpen} label="课程注册" value={stats?.enrollments ?? '—'} delay={0.15} />
          <StatCard icon={Trophy} label="活跃挑战" value={stats?.activeChallenges ?? '—'} color="#FF9F43" delay={0.2} />
        </div>

        {/* Two columns */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Student distribution chart */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="card-dark p-5"
          >
            <h2 className="text-sm font-semibold mb-4" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
              学员类型分布
            </h2>
            {(stats?.students ?? 0) === 0 ? (
              <div className="h-32 flex items-center justify-center">
                <p className="text-sm" style={{ color: '#444' }}>暂无学员数据</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fill: '#777', fontSize: 11, fontFamily: '"Noto Serif SC", serif' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#555', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#292B2D', border: '1px solid rgba(216,182,108,0.2)', borderRadius: '8px', color: '#fff' }}
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          {/* Top students */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card-dark p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
                XP排行榜
              </h2>
              <Link to="/admin/aq-students" className="text-xs" style={{ color: '#777' }}>
                全部学员 →
              </Link>
            </div>
            <div className="space-y-2">
              {topStudents.length === 0 && (
                <p className="text-sm text-center py-6" style={{ color: '#444' }}>暂无数据</p>
              )}
              {topStudents.map((s: any, i: number) => (
                <div key={i} className="flex items-center gap-3 py-1.5">
                  <span className="w-5 text-xs font-bold text-center" style={{ color: i < 3 ? '#D8B66C' : '#555' }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{ background: 'rgba(216,182,108,0.15)', color: '#D8B66C' }}
                  >
                    {s.full_name?.[0] ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate text-white">{s.full_name}</p>
                    {s.student_category === 'bayan_center' && (
                      <p className="text-xs" style={{ color: '#D8B66C' }}>🎓 百言</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Zap className="h-3 w-3" style={{ color: '#D8B66C' }} />
                    <span className="text-xs font-bold" style={{ color: '#D8B66C' }}>
                      {(s.xp_total ?? 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Recent enrollments */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="card-dark p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
              最近课程注册
            </h2>
            <Link to="/admin/aq-courses" className="text-xs" style={{ color: '#777' }}>
              管理课程 →
            </Link>
          </div>
          {recentEnrollments.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: '#444' }}>暂无注册记录</p>
          ) : (
            <div className="space-y-2">
              {recentEnrollments.map((e: any, i: number) => (
                <div
                  key={e.id ?? i}
                  className="flex items-center justify-between py-2"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <div>
                    <p className="text-sm text-white">{e.profiles?.full_name ?? '—'}</p>
                    <p className="text-xs" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
                      {e.courses?.title_zh ?? '—'}
                    </p>
                  </div>
                  {e.profiles?.student_category === 'bayan_center' && (
                    <span className="xp-badge">百言</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Quick links */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: '管理学员', icon: Users, to: '/admin/aq-students' },
            { label: '课程管理', icon: BookOpen, to: '/admin/aq-courses' },
            { label: '挑战管理', icon: Trophy, to: '/admin/aq-challenges' },
            { label: '数据报告', icon: TrendingUp, to: '/admin/analytics' },
          ].map(({ label, icon: Icon, to }, i) => (
            <motion.div
              key={to}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.04 }}
            >
              <Link to={to}>
                <div className="card-dark p-4 flex flex-col items-center gap-2 text-center cursor-pointer hover:border-gold/40 transition-colors">
                  <Icon className="h-5 w-5" style={{ color: '#D8B66C' }} />
                  <span className="text-xs" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
                    {label}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
