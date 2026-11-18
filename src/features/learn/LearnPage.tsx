import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Lock, CheckCircle2, ChevronRight, Clock, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

export default function LearnPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ['aq-published-courses'],
    queryFn: async () => {
      const { data } = await supabase
        .from('courses')
        .select('*')
        .eq('is_published', true)
        .order('sort_order');
      return data ?? [];
    },
  });

  const { data: progressMap = {} } = useQuery({
    queryKey: ['aq-all-progress', user?.id],
    queryFn: async () => {
      if (!user?.id) return {};
      const { data } = await supabase
        .from('course_progress')
        .select('*')
        .eq('student_id', user.id);
      const map: Record<string, any> = {};
      (data ?? []).forEach((p: any) => { map[p.course_id] = p; });
      return map;
    },
    enabled: !!user?.id,
  });

  const { data: profile } = useQuery({
    queryKey: ['aq-profile-sub', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('subscription_status, student_category')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const hasPremium =
    profile?.subscription_status === 'active' ||
    profile?.student_category === 'bayan_center';

  return (
    <StudentShell>
      <div className="px-4 py-5 space-y-6 pb-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1
            className="text-xl font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {t('learn.title', '学习')}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: '#777' }}>
            {t('learn.arabic_quest', '选择您的阿拉伯语学习路径')}
          </p>
        </motion.div>

        {/* Premium badge if Bayan student */}
        {profile?.student_category === 'bayan_center' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-3 rounded-xl flex items-center gap-3"
            style={{
              background: 'rgba(216,182,108,0.08)',
              border: '1px solid rgba(216,182,108,0.25)',
            }}
          >
            <span className="text-xl">🎓</span>
            <div>
              <p className="text-sm font-semibold" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
                {t('profile.bayan_student', '百言教育学员')}
              </p>
              <p className="text-xs" style={{ color: '#777' }}>
                {t('profile.free_access', '您已享有全部课程免费访问权限')}
              </p>
            </div>
          </motion.div>
        )}

        {/* Course cards */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="shimmer h-36 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map((course: any, idx: number) => {
              const prog = progressMap[course.id];
              const percent = Math.round(prog?.percentage_complete ?? 0);
              const lessonsCompleted = prog?.lessons_completed ?? 0;
              const isPremium = course.content_access === 'premium' && !hasPremium;

              return (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                >
                  <Link
                    to={isPremium ? '#' : `/student/learn/${course.id}`}
                    className={`block card-dark p-5 ${isPremium ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <BookOpen className="h-4 w-4" style={{ color: '#D8B66C' }} />
                          {isPremium && (
                            <span className="xp-badge flex items-center gap-1">
                              <Lock className="h-3 w-3" /> {t('learn.premium', '高级')}
                            </span>
                          )}
                        </div>
                        <h2
                          className="text-base font-bold"
                          style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
                        >
                          {course.title_zh}
                        </h2>
                        <p
                          className="text-sm mt-1"
                          style={{ color: '#D8B66C', fontFamily: '"Noto Naskh Arabic", serif', direction: 'rtl', textAlign: 'right' }}
                        >
                          {course.title_ar}
                        </p>
                        <p className="text-xs mt-2 leading-relaxed" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
                          {course.description_zh}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 ml-2 mt-1 flex-shrink-0" style={{ color: '#555' }} />
                    </div>

                    {/* Progress */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: '#D8B66C' }} />
                            <span className="text-xs" style={{ color: '#777' }}>
                              {lessonsCompleted} {t('learn.lessons', '节课')}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-semibold" style={{ color: '#D8B66C' }}>
                          {percent}%
                        </span>
                      </div>
                      <div className="progress-track h-1.5">
                        <motion.div
                          className="progress-gold h-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.8, delay: 0.3 + idx * 0.1 }}
                        />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* CTA for external students without premium */}
        {!hasPremium && profile?.student_category === 'external' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="card-dark p-5 text-center"
            style={{ borderColor: 'rgba(216,182,108,0.25)' }}
          >
            <Zap className="h-7 w-7 mx-auto mb-2" style={{ color: '#D8B66C' }} />
            <p className="font-semibold text-sm mb-1" style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}>
              {t('profile.upgrade_title', '解锁全部课程内容')}
            </p>
            <p className="text-xs mb-3" style={{ color: '#777' }}>
              {t('profile.upgrade_desc', '订阅高级版，访问所有阿拉伯语课程')}
            </p>
            <Link to="/student/profile">
              <button className="btn-gold px-5 py-2 text-sm">
                {t('profile.view_plans', '查看订阅计划')}
              </button>
            </Link>
          </motion.div>
        )}
      </div>
    </StudentShell>
  );
}
