import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Zap, Flame, BookOpen, Target, Award, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function StatRow({ label, value, icon: Icon, color = '#D8B66C' }: {
  label: string; value: string | number;
  icon: React.ComponentType<any>;
  color?: string;
}) {
  return (
    <div className="flex items-center justify-between py-3"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4" style={{ color }} />
        <span className="text-sm" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
          {label}
        </span>
      </div>
      <span className="text-sm font-bold" style={{ color: '#FFFFFF' }}>{value}</span>
    </div>
  );
}

export default function ProgressPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: profile } = useQuery({
    queryKey: ['aq-profile-progress', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('xp_total, current_streak, longest_streak, subscription_status, student_category')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: achievements = [] } = useQuery({
    queryKey: ['aq-all-achievements', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: earned } = await supabase
        .from('student_achievements')
        .select('achievement_id, earned_at')
        .eq('student_id', user.id);

      const earnedSet = new Set((earned ?? []).map((e: any) => e.achievement_id));

      const { data: all } = await supabase
        .from('achievements')
        .select('*')
        .eq('is_active', true)
        .order('requirement_value');

      return (all ?? []).map((a: any) => ({
        ...a,
        earned: earnedSet.has(a.id),
      }));
    },
    enabled: !!user?.id,
  });

  const { data: courseProgressList = [] } = useQuery({
    queryKey: ['aq-progress-list', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('course_progress')
        .select('*, courses(title_zh, title_ar)')
        .eq('student_id', user.id);
      return data ?? [];
    },
    enabled: !!user?.id,
  });

  const { data: lessonCount } = useQuery({
    queryKey: ['aq-lesson-count', user?.id],
    queryFn: async () => {
      if (!user?.id) return 0;
      const { count } = await supabase
        .from('lesson_progress')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', user.id)
        .eq('is_completed', true);
      return count ?? 0;
    },
    enabled: !!user?.id,
  });

  const earnedCount = achievements.filter((a: any) => a.earned).length;
  const xp = profile?.xp_total ?? 0;
  const streak = profile?.current_streak ?? 0;
  const longestStreak = profile?.longest_streak ?? 0;

  return (
    <StudentShell>
      <div className="px-4 py-5 space-y-6 pb-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1
            className="text-xl font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {t('progress.title', '我的进度')}
          </h1>
        </motion.div>

        {/* XP hero card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="card-dark p-5 text-center"
          style={{
            background: 'linear-gradient(135deg, #1f2123, #292B2D)',
            borderColor: 'rgba(216,182,108,0.3)',
          }}
        >
          <Zap className="h-7 w-7 mx-auto mb-2" style={{ color: '#D8B66C' }} />
          <p className="text-3xl font-bold" style={{ color: '#D8B66C' }}>
            {xp.toLocaleString()}
          </p>
          <p className="text-sm mt-1" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
            {t('dashboard.total_xp', '总经验值')}
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card-dark px-4"
        >
          <StatRow
            icon={Flame}
            label={t('dashboard.current_streak', '当前连续学习')}
            value={`${streak} 天`}
            color="#FF6B2B"
          />
          <StatRow
            icon={TrendingUp}
            label={t('progress.longest_streak', '最长连续天数')}
            value={`${longestStreak} 天`}
            color="#FF9F43"
          />
          <StatRow
            icon={BookOpen}
            label={t('progress.completed_lessons', '已完成课程')}
            value={lessonCount ?? 0}
          />
          <StatRow
            icon={Award}
            label={t('progress.achievements', '已获成就')}
            value={`${earnedCount} / ${achievements.length}`}
          />
        </motion.div>

        {/* Course progress */}
        {courseProgressList.length > 0 && (
          <section>
            <h2
              className="text-sm font-semibold mb-3"
              style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}
            >
              {t('progress.courses', '课程进度')}
            </h2>
            <div className="space-y-3">
              {courseProgressList.map((cp: any, i: number) => (
                <motion.div
                  key={cp.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.06 }}
                  className="card-dark p-4"
                >
                  <div className="flex justify-between mb-2">
                    <p
                      className="text-sm font-semibold"
                      style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
                    >
                      {cp.courses?.title_zh}
                    </p>
                    <span className="text-sm font-bold" style={{ color: '#D8B66C' }}>
                      {Math.round(cp.percentage_complete)}%
                    </span>
                  </div>
                  <div className="progress-track h-1.5">
                    <motion.div
                      className="progress-gold h-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${cp.percentage_complete}%` }}
                      transition={{ duration: 0.8, delay: 0.3 + i * 0.1 }}
                    />
                  </div>
                  <p className="text-xs mt-1.5" style={{ color: '#555' }}>
                    {cp.lessons_completed} {t('learn.lessons', '节课')} · {cp.total_xp_earned} XP
                  </p>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Achievements grid */}
        <section>
          <h2
            className="text-sm font-semibold mb-3"
            style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}
          >
            {t('progress.achievements', '成就')} ({earnedCount}/{achievements.length})
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {achievements.map((a: any, i: number) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.04 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl"
                style={{
                  background: a.earned ? 'rgba(216,182,108,0.08)' : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${a.earned ? 'rgba(216,182,108,0.3)' : 'rgba(255,255,255,0.06)'}`,
                }}
              >
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center text-xl ${!a.earned ? 'grayscale opacity-40' : ''}`}
                  style={{
                    background: a.earned ? 'rgba(216,182,108,0.15)' : 'rgba(255,255,255,0.05)',
                  }}
                >
                  {a.icon}
                </div>
                <p
                  className="text-xs text-center leading-tight"
                  style={{
                    color: a.earned ? '#D8B66C' : '#444',
                    fontFamily: '"Noto Serif SC", serif',
                  }}
                >
                  {a.title_zh}
                </p>
                {a.earned && (
                  <span className="text-xs xp-badge">+{a.xp_reward}</span>
                )}
              </motion.div>
            ))}
          </div>

          {achievements.length === 0 && (
            <div className="text-center py-8">
              <Target className="h-8 w-8 mx-auto mb-2" style={{ color: '#333' }} />
              <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
                {t('progress.no_achievements', '完成课程解锁成就')}
              </p>
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
}
