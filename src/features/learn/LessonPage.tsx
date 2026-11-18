import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Volume2, CheckCircle2, XCircle, Zap, ChevronRight, ChevronLeft, Trophy
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

// ── Content block renderers ─────────────────────────────────────────────────

function TextBlock({ content }: { content: { text: string; size?: string } }) {
  return (
    <p
      className="leading-relaxed"
      style={{
        color: '#CCCCCC',
        fontFamily: '"Noto Serif SC", serif',
        fontSize: content.size === 'large' ? '1rem' : '0.9rem',
      }}
    >
      {content.text}
    </p>
  );
}

function VocabularyBlock({ content }: {
  content: { arabic: string; chinese: string; transliteration: string; audio_url?: string }
}) {
  return (
    <div className="vocab-card">
      <p className="arabic-display mb-1">{content.arabic}</p>
      <p
        className="text-xs mb-2"
        style={{ color: '#777', fontFamily: 'Inter, sans-serif', letterSpacing: '0.05em' }}
      >
        {content.transliteration}
      </p>
      <div className="h-px mx-auto w-16 mb-2" style={{ background: 'rgba(216,182,108,0.25)' }} />
      <p
        style={{
          color: '#FFFFFF',
          fontFamily: '"Noto Serif SC", serif',
          fontWeight: 600,
          fontSize: '0.95rem',
        }}
      >
        {content.chinese}
      </p>
      {content.audio_url && (
        <button
          className="mt-3 flex items-center gap-1.5 mx-auto text-xs px-3 py-1.5 rounded-lg transition-colors"
          style={{
            background: 'rgba(216,182,108,0.12)',
            border: '1px solid rgba(216,182,108,0.25)',
            color: '#D8B66C',
          }}
          onClick={() => {
            if (content.audio_url) new Audio(content.audio_url).play().catch(() => {});
          }}
        >
          <Volume2 className="h-3.5 w-3.5" />
          播放发音
        </button>
      )}
    </div>
  );
}

function ExampleSentenceBlock({ content }: {
  content: { arabic: string; chinese: string; transliteration: string }
}) {
  return (
    <div
      className="p-4 rounded-xl"
      style={{
        background: 'rgba(216,182,108,0.06)',
        border: '1px solid rgba(216,182,108,0.18)',
      }}
    >
      <p
        className="text-base font-semibold mb-1 text-right"
        style={{ color: '#D8B66C', fontFamily: '"Noto Naskh Arabic", serif', direction: 'rtl' }}
      >
        {content.arabic}
      </p>
      <p className="text-xs mb-1" style={{ color: '#777', fontFamily: 'Inter, sans-serif' }}>
        {content.transliteration}
      </p>
      <p
        className="text-sm"
        style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}
      >
        {content.chinese}
      </p>
    </div>
  );
}

function ContentBlock({ block }: { block: any }) {
  const { block_type, content } = block;
  switch (block_type) {
    case 'text_zh':     return <TextBlock content={content} />;
    case 'text_ar':     return <TextBlock content={content} />;
    case 'vocabulary':  return <VocabularyBlock content={content} />;
    case 'example_sentence': return <ExampleSentenceBlock content={content} />;
    case 'image':
      return content.url ? (
        <div className="rounded-xl overflow-hidden">
          <img src={content.url} alt={content.alt ?? ''} className="w-full object-cover max-h-48" />
          {content.caption_zh && (
            <p className="text-xs text-center pt-2" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
              {content.caption_zh}
            </p>
          )}
        </div>
      ) : null;
    default:
      return null;
  }
}

// ── Lesson completion overlay ───────────────────────────────────────────────

function CompletionOverlay({
  xpEarned,
  lessonTitle,
  onContinue,
}: {
  xpEarned: number;
  lessonTitle: string;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ backgroundColor: 'rgba(17,19,21,0.95)', backdropFilter: 'blur(8px)' }}
    >
      <motion.div
        initial={{ scale: 0.7, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 200 }}
        className="card-dark p-8 max-w-sm w-full text-center"
        style={{ borderColor: 'rgba(216,182,108,0.4)' }}
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 300 }}
          className="text-5xl mb-4"
        >
          🏆
        </motion.div>
        <h2
          className="text-xl font-bold mb-2"
          style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
        >
          {t('learn.lesson_complete', '课程完成！')}
        </h2>
        <p className="text-sm mb-5" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>
          {lessonTitle}
        </p>
        <div
          className="flex items-center justify-center gap-2 py-3 rounded-xl mb-6"
          style={{ background: 'rgba(216,182,108,0.1)', border: '1px solid rgba(216,182,108,0.25)' }}
        >
          <Zap className="h-5 w-5" style={{ color: '#D8B66C' }} />
          <span className="text-lg font-bold" style={{ color: '#D8B66C' }}>
            +{xpEarned} XP
          </span>
        </div>
        <button className="btn-gold w-full py-3 text-sm" onClick={onContinue}>
          {t('learn.continue_learning', '继续学习')} →
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Main Lesson Page ────────────────────────────────────────────────────────

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCompletion, setShowCompletion] = useState(false);

  const { data: lesson, isLoading } = useQuery({
    queryKey: ['aq-lesson', lessonId],
    queryFn: async () => {
      if (!lessonId) return null;
      const { data } = await supabase
        .from('lessons')
        .select(`
          *,
          lesson_content (*)
        `)
        .eq('id', lessonId)
        .single();
      if (data?.lesson_content) {
        data.lesson_content.sort((a: any, b: any) => a.sort_order - b.sort_order);
      }
      return data;
    },
    enabled: !!lessonId,
  });

  const { data: alreadyCompleted } = useQuery({
    queryKey: ['aq-lesson-done', user?.id, lessonId],
    queryFn: async () => {
      if (!user?.id || !lessonId) return false;
      const { data } = await supabase
        .from('lesson_progress')
        .select('is_completed')
        .eq('student_id', user.id)
        .eq('lesson_id', lessonId)
        .maybeSingle();
      return data?.is_completed ?? false;
    },
    enabled: !!user?.id && !!lessonId,
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !lesson) return;
      const xp = lesson.xp_reward ?? 10;

      // Upsert lesson progress
      await supabase.from('lesson_progress').upsert({
        student_id: user.id,
        lesson_id: lesson.id,
        is_completed: true,
        xp_earned: xp,
        completed_at: new Date().toISOString(),
      }, { onConflict: 'student_id,lesson_id' });

      // Log XP transaction
      await supabase.from('xp_transactions').insert({
        student_id: user.id,
        amount: xp,
        reason: `课程完成: ${lesson.title_zh}`,
        reference_id: lesson.id,
        reference_type: 'lesson',
      });

      // Increment XP on profile (try RPC first, fall back to direct update)
      try {
        const rpcResult = await supabase.rpc('increment_xp', { user_id: user.id, xp_amount: xp });
        if (rpcResult.error) throw rpcResult.error;
      } catch {
        // Fallback: read current XP, then increment
        const { data: currentProfile } = await supabase
          .from('profiles')
          .select('xp_total')
          .eq('id', user.id)
          .single();
        await supabase
          .from('profiles')
          .update({ xp_total: (currentProfile?.xp_total ?? 0) + xp })
          .eq('id', user.id);
      }

      return xp;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aq-profile'] });
      queryClient.invalidateQueries({ queryKey: ['aq-course-progress'] });
      queryClient.invalidateQueries({ queryKey: ['aq-completed-lessons'] });
      setShowCompletion(true);
    },
    onError: () => {
      toast.error(t('learn.save_error', '保存进度失败，请重试'));
    },
  });

  if (isLoading) {
    return (
      <StudentShell>
        <div className="p-4 space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="shimmer h-20 rounded-xl" />)}
        </div>
      </StudentShell>
    );
  }

  if (!lesson) {
    return (
      <StudentShell>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <XCircle className="h-10 w-10" style={{ color: '#EF4444' }} />
          <p style={{ color: '#777' }}>{t('learn.lesson_not_found', '课程未找到')}</p>
          <button onClick={() => navigate(-1)} className="btn-ghost px-4 py-2 text-sm">
            {t('common.back', '返回')}
          </button>
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      {/* Completion overlay */}
      <AnimatePresence>
        {showCompletion && (
          <CompletionOverlay
            xpEarned={lesson.xp_reward ?? 10}
            lessonTitle={lesson.title_zh}
            onContinue={() => navigate(-1)}
          />
        )}
      </AnimatePresence>

      <div className="pb-24">
        {/* Top bar */}
        <div
          className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3"
          style={{
            backgroundColor: 'rgba(17,19,21,0.95)',
            borderBottom: '1px solid rgba(216,182,108,0.1)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <button onClick={() => navigate(-1)} style={{ color: '#777' }}>
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1 min-w-0">
            <p
              className="text-sm font-semibold truncate"
              style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
            >
              {lesson.title_zh}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Zap className="h-4 w-4" style={{ color: '#D8B66C' }} />
            <span className="text-sm font-bold" style={{ color: '#D8B66C' }}>
              +{lesson.xp_reward}
            </span>
          </div>
        </div>

        {/* Lesson header */}
        <div className="px-4 py-5">
          <div className="flex items-center gap-2 mb-1">
            {alreadyCompleted && (
              <span className="flex items-center gap-1 xp-badge">
                <CheckCircle2 className="h-3 w-3" />
                {t('learn.completed', '已完成')}
              </span>
            )}
          </div>
          <h1
            className="text-lg font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {lesson.title_zh}
          </h1>
          <p
            className="text-base mt-1"
            style={{ color: '#D8B66C', fontFamily: '"Noto Naskh Arabic", serif', direction: 'rtl' }}
          >
            {lesson.title_ar}
          </p>
        </div>

        {/* Content blocks */}
        <div className="px-4 space-y-5">
          {(lesson.lesson_content ?? []).map((block: any, i: number) => (
            <motion.div
              key={block.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <ContentBlock block={block} />
            </motion.div>
          ))}

          {(lesson.lesson_content ?? []).length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
                {t('learn.content_coming', '课程内容即将更新')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Fixed bottom: Complete button */}
      <div
        className="fixed bottom-0 left-0 right-0 px-4 pb-safe pt-3 z-20"
        style={{
          backgroundColor: 'rgba(17,19,21,0.97)',
          borderTop: '1px solid rgba(216,182,108,0.15)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {alreadyCompleted ? (
          <button
            onClick={() => navigate(-1)}
            className="btn-ghost w-full py-3 text-sm flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span style={{ fontFamily: '"Noto Serif SC", serif' }}>
              {t('learn.already_completed', '已完成 · 返回')}
            </span>
          </button>
        ) : (
          <button
            onClick={() => completeMutation.mutate()}
            disabled={completeMutation.isPending}
            className="btn-gold w-full py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Trophy className="h-4 w-4" />
            <span style={{ fontFamily: '"Noto Serif SC", serif' }}>
              {completeMutation.isPending
                ? t('common.loading', '保存中...')
                : t('learn.mark_complete', '完成课程 (+' + lesson.xp_reward + ' XP)')}
            </span>
          </button>
        )}
      </div>
    </StudentShell>
  );
}
