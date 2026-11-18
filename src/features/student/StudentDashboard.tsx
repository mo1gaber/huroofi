import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Trophy, Flame, Star, ChevronRight, Zap, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

// ── Animated stat card ──────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function StatCard({
  icon: Icon,
  value,
  label,
  color = '#D8B66C',
  delay = 0,
}: {
  icon: React.ComponentType<any>;
  value: string | number;
  label: string;
  color?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
      className="card-dark p-4 flex flex-col gap-2"
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center"
        style={{ background: `${color}18` }}
      >
        <Icon className="h-5 w-5" style={{ color }} />
      </div>
      <p className="text-2xl font-bold" style={{ color: '#FFFFFF' }}>
        {value}
      </p>
      <p className="text-xs" style={{ color: '#777777', fontFamily: '"Noto Serif SC", sans-serif' }}>
        {label}
      </p>
    </motion.div>
  );
}

// ── Course card ──────────────────────────────────────────────────────────────
function CourseCard({
  titleZh,
  titleAr,
  percent,
  lessonsCompleted,
  courseId,
  delay = 0,
}: {
  titleZh: string;
  titleAr: string;
  percent: number;
  lessonsCompleted: number;
  courseId: string;
  delay?: number;
}) {
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, delay }}
    >
      <Link to={`/student/learn/${courseId}`} className="block lesson-card p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p
              className="font-semibold text-sm"
              style={{
                color: '#FFFFFF',
                fontFamily: '"Noto Serif SC", serif',
              }}
            >
              {titleZh}
            </p>
            <p
              className="text-sm mt-0.5"
              style={{
                color: '#D8B66C',
                fontFamily: '"Noto Naskh Arabic", serif',
                direction: 'rtl',
              }}
            >
              {titleAr}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="xp-badge">{percent}%</span>
            <ChevronRight className="h-4 w-4" style={{ color: '#555' }} />
          </div>
        </div>

        {/* Progress bar */}
        <div className="progress-track h-1.5 w-full">
          <motion.div
            className="progress-gold h-full"
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.8, delay: delay + 0.2 }}
          />
        </div>
        <p className="text-xs mt-1.5" style={{ color: '#555' }}>
          {lessonsCompleted} {t('learn.lessons', '节课')} {t('learn.completed', '已完成')}
        </p>
      </Link>
    </motion.div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────────────────
export default function ArabicQuestDashboard() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  // Fetch student's extended profile (xp, streak, etc.)
  const { data: profile } = useQuery({
    queryKey: ['aq-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('xp_total, current_streak, longest_streak, last_active_date, subscription_status, student_category')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch course progress
  const { data: courseProgress = [] } = useQuery({
    queryKey: ['aq-course-progress', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('course_progress')
        .select(`
          *,
          courses (id, title_zh, title_ar, course_type)
        `)
        .eq('student_id', user.id)
        .order('last_activity_at', { ascending: false });
      return data ?? [];
    },
    enabled: !!user?.id,
  });

  // Fetch enrolled courses (even without progress yet)
  const { data: enrolledCourses = [] } = useQuery({
    queryKey: ['aq-enrollments', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('course_enrollments')
        .select(`
          *,
          courses (id, title_zh, title_ar, course_type, is_published)
        `)
        .eq('student_id', user.id)
        .eq('is_active', true);
      return data ?? [];
    },
    enabled: !!user?.id,
  });

  // If no enrollment yet, show published courses
  const { data: allCourses = [] } = useQuery({
    queryKey: ['aq-all-courses'],
    queryFn: async () => {
      const { data } = await supabase
        .from('courses')
        .select('*')
        .eq('is_published', true)
        .order('sort_order');
      return data ?? [];
    },
    enabled: enrolledCourses.length === 0,
  });

  // Fetch recent achievements
  const { data: recentAchievements = [] } = useQuery({
    queryKey: ['aq-achievements', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('student_achievements')
        .select('*, achievements(title_zh, icon, category)')
        .eq('student_id', user.id)
        .order('earned_at', { ascending: false })
        .limit(4);
      return data ?? [];
    },
    enabled: !!user?.id,
  });

  // Fetch active weekly challenge
  const { data: activeChallenge } = useQuery({
    queryKey: ['aq-active-challenge'],
    queryFn: async () => {
      const { data } = await supabase
        .from('weekly_challenges')
        .select('*')
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString().split('T')[0])
        .order('start_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const displayName = user?.full_name?.split(' ')[0] ?? '同学';
  const xp = profile?.xp_total ?? 0;
  const streak = profile?.current_streak ?? 0;

  // Merge enrollment + progress data
  const coursesToShow = enrolledCourses.length > 0
    ? enrolledCourses.map((e: any) => {
        const prog = courseProgress.find((p: any) => p.course_id === e.course_id);
        return {
          id: e.courses?.id ?? e.course_id,
          title_zh: e.courses?.title_zh ?? '',
          title_ar: e.courses?.title_ar ?? '',
          percent: Math.round(prog?.percentage_complete ?? 0),
          lessonsCompleted: prog?.lessons_completed ?? 0,
        };
      })
    : allCourses.map((c: any) => ({
        id: c.id,
        title_zh: c.title_zh,
        title_ar: c.title_ar,
        percent: 0,
        lessonsCompleted: 0,
      }));

  return (
    <StudentShell>
      <div className="px-4 py-5 space-y-6 pb-4">
        {/* ── Welcome ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <p className="text-sm mb-0.5" style={{ color: '#777777', fontFamily: '"Noto Serif SC", serif' }}>
            {t('dashboard.welcome_back', '欢迎回来')}
          </p>
          <h1
            className="text-xl font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {displayName} 👋
          </h1>

          {streak > 0 && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{ background: 'rgba(255,107,43,0.15)', border: '1px solid rgba(255,107,43,0.3)' }}>
              <Flame className="h-3.5 w-3.5" style={{ color: '#FF6B2B' }} />
              <span className="text-xs font-semibold" style={{ color: '#FF9F43' }}>
                {streak} {t('dashboard.days', '天')} {t('dashboard.current_streak', '连续学习')}
              </span>
            </div>
          )}
        </motion.div>

        {/* ── Stats grid ── */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            icon={Zap}
            value={xp.toLocaleString()}
            label={t('dashboard.total_xp', '总经验值')}
            color="#D8B66C"
            delay={0.1}
          />
          <StatCard
            icon={Flame}
            value={streak}
            label={t('dashboard.current_streak', '连续天数')}
            color="#FF6B2B"
            delay={0.15}
          />
          <StatCard
            icon={Star}
            value={recentAchievements.length}
            label={t('dashboard.achievements', '成就')}
            color="#A78BFA"
            delay={0.2}
          />
        </div>

        {/* ── Learning paths ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2
              className="text-sm font-semibold"
              style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}
            >
              {t('dashboard.current_streak', '我的学习路径')}
            </h2>
            <Link
              to="/student/learn"
              className="text-xs flex items-center gap-1 transition-opacity hover:opacity-70"
              style={{ color: '#777777' }}
            >
              {t('common.view_all', '全部')}
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          {coursesToShow.length === 0 ? (
            <div
              className="card-dark p-6 text-center"
            >
              <BookOpen className="h-8 w-8 mx-auto mb-2" style={{ color: '#D8B66C' }} />
              <p className="text-sm" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
                {t('learn.start_learning', '开始您的阿拉伯语之旅')}
              </p>
              <Link to="/student/learn">
                <button className="btn-gold mt-3 px-5 py-2 text-sm">
                  {t('learn.start_learning', '开始学习')}
                </button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {coursesToShow.map((course: any, i: number) => (
                <CourseCard
                  key={course.id}
                  courseId={course.id}
                  titleZh={course.title_zh}
                  titleAr={course.title_ar}
                  percent={course.percent}
                  lessonsCompleted={course.lessonsCompleted}
                  delay={0.1 + i * 0.05}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── Active challenge ── */}
        {activeChallenge && (
          <section>
            <h2
              className="text-sm font-semibold mb-3"
              style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}
            >
              {t('challenges.current', '当前挑战')}
            </h2>
            <Link to="/student/challenges">
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.3 }}
                className="card-dark p-4 relative overflow-hidden"
                style={{
                  borderColor: 'rgba(216,182,108,0.3)',
                  background: 'linear-gradient(135deg, #1f2123, #292B2D)',
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(216,182,108,0.15)' }}
                  >
                    <Trophy className="h-5 w-5" style={{ color: '#D8B66C' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="font-semibold text-sm"
                      style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
                    >
                      {activeChallenge.title_zh}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: '#777' }}>
                      {activeChallenge.description_zh}
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <Zap className="h-3 w-3" style={{ color: '#D8B66C' }} />
                      <span className="text-xs font-semibold xp-badge">
                        +{activeChallenge.xp_reward} XP
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 self-center flex-shrink-0" style={{ color: '#555' }} />
                </div>
              </motion.div>
            </Link>
          </section>
        )}

        {/* ── Recent achievements ── */}
        {recentAchievements.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2
                className="text-sm font-semibold"
                style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}
              >
                {t('dashboard.achievements', '最近成就')}
              </h2>
              <Link
                to="/student/progress"
                className="text-xs"
                style={{ color: '#777' }}
              >
                {t('common.view_all', '全部')}
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {recentAchievements.slice(0, 4).map((sa: any, i: number) => (
                <motion.div
                  key={sa.id}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className="achievement-badge w-12 h-12 text-xl"
                  >
                    {sa.achievements?.icon ?? '🏆'}
                  </div>
                  <p
                    className="text-xs text-center leading-tight"
                    style={{
                      color: '#D8B66C',
                      fontFamily: '"Noto Serif SC", serif',
                    }}
                  >
                    {sa.achievements?.title_zh ?? '成就'}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* ── Quick actions ── */}
        <section>
          <h2
            className="text-sm font-semibold mb-3"
            style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}
          >
            {t('dashboard.recommended', '快速开始')}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/student/learn">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn-gold w-full py-3.5 text-sm flex items-center justify-center gap-2"
              >
                <BookOpen className="h-4 w-4" />
                <span style={{ fontFamily: '"Noto Serif SC", serif' }}>
                  {t('learn.continue_learning', '继续学习')}
                </span>
              </motion.button>
            </Link>
            <Link to="/student/challenges">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn-ghost w-full py-3.5 text-sm flex items-center justify-center gap-2"
              >
                <Target className="h-4 w-4" />
                <span style={{ fontFamily: '"Noto Serif SC", serif' }}>
                  {t('challenges.title', '每周挑战')}
                </span>
              </motion.button>
            </Link>
          </div>
        </section>
      </div>
    </StudentShell>
  );
}
