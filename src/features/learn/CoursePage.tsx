import { useQuery } from '@tanstack/react-query';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight, CheckCircle2, Lock, Clock, Zap, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

export default function CoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const { data: course } = useQuery({
    queryKey: ['aq-course', courseId],
    queryFn: async () => {
      if (!courseId) return null;
      const { data } = await supabase
        .from('courses')
        .select('*')
        .eq('id', courseId)
        .single();
      return data;
    },
    enabled: !!courseId,
  });

  const { data: levels = [] } = useQuery({
    queryKey: ['aq-levels', courseId],
    queryFn: async () => {
      if (!courseId) return [];
      const { data } = await supabase
        .from('course_levels')
        .select(`
          *,
          modules (
            id, module_number, title_zh, title_ar, is_published, sort_order,
            lessons (id, lesson_number, title_zh, title_ar, content_access, xp_reward, estimated_minutes, is_published, sort_order)
          )
        `)
        .eq('course_id', courseId)
        .eq('is_published', true)
        .order('level_number');
      return data ?? [];
    },
    enabled: !!courseId,
  });

  const { data: completedLessons = [] } = useQuery({
    queryKey: ['aq-completed-lessons', user?.id, courseId],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('lesson_progress')
        .select('lesson_id')
        .eq('student_id', user.id)
        .eq('is_completed', true);
      return (data ?? []).map((r: any) => r.lesson_id);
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

  const completedSet = new Set(completedLessons);

  if (!course) {
    return (
      <StudentShell>
        <div className="flex items-center justify-center h-64">
          <div className="shimmer h-8 w-48 rounded-lg" />
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      <div className="pb-6">
        {/* Header */}
        <div
          className="px-4 pt-4 pb-5"
          style={{ background: 'linear-gradient(180deg, #1a1c1e 0%, #111315 100%)' }}
        >
          <button
            onClick={() => navigate('/student/learn')}
            className="flex items-center gap-1 mb-4"
            style={{ color: '#777' }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">{t('learn.title', '学习')}</span>
          </button>

          <h1
            className="text-lg font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {course.title_zh}
          </h1>
          <p
            className="text-base mt-1"
            style={{ color: '#D8B66C', fontFamily: '"Noto Naskh Arabic", serif', direction: 'rtl' }}
          >
            {course.title_ar}
          </p>
          <p className="text-xs mt-2 leading-relaxed" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
            {course.description_zh}
          </p>
        </div>

        {/* Levels + Modules + Lessons */}
        <div className="px-4 space-y-6 mt-2">
          {levels.map((level: any, li: number) => (
            <motion.div
              key={level.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: li * 0.07 }}
            >
              {/* Level header */}
              <div
                className="flex items-center gap-2 mb-3 p-3 rounded-xl"
                style={{ background: 'rgba(216,182,108,0.08)', border: '1px solid rgba(216,182,108,0.18)' }}
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ background: '#D8B66C', color: '#111315' }}
                >
                  {level.level_number}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
                    {level.title_zh}
                  </p>
                  <p className="text-xs" style={{ color: '#777' }}>
                    {t('learn.xp_reward', '奖励')} {level.xp_reward} XP
                  </p>
                </div>
              </div>

              {/* Modules */}
              {(level.modules ?? [])
                .filter((m: any) => m.is_published)
                .sort((a: any, b: any) => a.sort_order - b.sort_order)
                .map((mod: any, mi: number) => (
                  <div key={mod.id} className="mb-4">
                    <div className="flex items-center gap-2 mb-2 px-1">
                      <BookOpen className="h-3.5 w-3.5" style={{ color: '#555' }} />
                      <p className="text-xs font-medium" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
                        {t('learn.module', '单元')} {mod.module_number}：{mod.title_zh}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {(mod.lessons ?? [])
                        .filter((l: any) => l.is_published)
                        .sort((a: any, b: any) => a.sort_order - b.sort_order)
                        .map((lesson: any, lsi: number) => {
                          const done = completedSet.has(lesson.id);
                          const locked = lesson.content_access === 'premium' && !hasPremium;

                          return (
                            <motion.div
                              key={lesson.id}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: li * 0.07 + mi * 0.04 + lsi * 0.03 }}
                            >
                              {locked ? (
                                <div className="lesson-card locked p-3.5 flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div
                                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                                      style={{ background: 'rgba(119,119,119,0.15)' }}
                                    >
                                      <Lock className="h-4 w-4" style={{ color: '#555' }} />
                                    </div>
                                    <div>
                                      <p className="text-sm font-medium" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
                                        {lesson.title_zh}
                                      </p>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        <Clock className="h-3 w-3" style={{ color: '#444' }} />
                                        <span className="text-xs" style={{ color: '#444' }}>
                                          {lesson.estimated_minutes} {t('learn.minutes', '分钟')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <span className="xp-badge opacity-50">
                                    {t('learn.premium', '高级')}
                                  </span>
                                </div>
                              ) : (
                                <Link to={`/student/lesson/${lesson.id}`}>
                                  <div
                                    className={`lesson-card p-3.5 flex items-center justify-between ${done ? 'completed' : ''}`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div
                                        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                                        style={{
                                          background: done
                                            ? 'rgba(216,182,108,0.2)'
                                            : 'rgba(216,182,108,0.1)',
                                        }}
                                      >
                                        {done ? (
                                          <CheckCircle2 className="h-4 w-4" style={{ color: '#D8B66C' }} />
                                        ) : (
                                          <span className="text-xs font-bold" style={{ color: '#D8B66C' }}>
                                            {lesson.lesson_number}
                                          </span>
                                        )}
                                      </div>
                                      <div>
                                        <p
                                          className="text-sm font-medium"
                                          style={{ color: done ? '#D8B66C' : '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
                                        >
                                          {lesson.title_zh}
                                        </p>
                                        <div className="flex items-center gap-3 mt-0.5">
                                          <div className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" style={{ color: '#555' }} />
                                            <span className="text-xs" style={{ color: '#555' }}>
                                              {lesson.estimated_minutes} {t('learn.minutes', '分钟')}
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <Zap className="h-3 w-3" style={{ color: '#D8B66C' }} />
                                            <span className="text-xs" style={{ color: '#D8B66C' }}>
                                              +{lesson.xp_reward} XP
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <ChevronRight className="h-4 w-4" style={{ color: '#555' }} />
                                  </div>
                                </Link>
                              )}
                            </motion.div>
                          );
                        })}
                    </div>
                  </div>
                ))}
            </motion.div>
          ))}

          {levels.length === 0 && (
            <div className="text-center py-12">
              <BookOpen className="h-10 w-10 mx-auto mb-3" style={{ color: '#333' }} />
              <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
                {t('learn.no_content', '课程内容即将上线')}
              </p>
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
