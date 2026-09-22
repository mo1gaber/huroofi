import { useQuery } from '@tanstack/react-query';
import { Brain, Clock, CheckCircle2, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from 'react-i18next';

export default function StudentQuizzesPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: ['student-quizzes', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase.from('group_members').select('group_id').eq('student_id', user.id);
      const myGroupIds = memberData?.map((m: any) => m.group_id) || [];
      if (myGroupIds.length === 0) return [];

      const { data, error } = await supabase
        .from('quizzes')
        .select('*, questions(id)')
        .in('group_id', myGroupIds)
        .eq('is_published', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ['student-quiz-attempts', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('student_id', user.id);
      if (error) throw error;
      return (data as any[]) || [];
    },
    enabled: !!user,
  });

  const safeQuizzes = quizzes ?? [];
  const safeAttempts = attempts ?? [];

  const getAttempt = (quizId: string) =>
    safeAttempts.find((s) => s.quiz_id === quizId && s.status === 'submitted');

  return (
    <AppShell title={t('nav.quizzes')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">{t('student_pages.quizzes.title')}</h1>
          <p className="text-sm text-gray-500">{t('student_pages.quizzes.subtitle')}</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeQuizzes.length === 0 ? (
          <p className="text-gray-500 text-center py-12">{t('student_pages.quizzes.empty')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeQuizzes.map((quiz) => {
              const attempt = getAttempt(quiz.id);
              const isCompleted = !!attempt;
              return (
                <Card key={quiz.id} hover>
                  <CardHeader
                    title={quiz.title}
                    subtitle={quiz.description || 'Test your knowledge'}
                    icon={<Brain className="h-5 w-5" />}
                    action={isCompleted
                      ? <Badge variant="success" size="sm"><CheckCircle2 className="h-3 w-3 mr-1 inline" />Done</Badge>
                      : <Badge variant="purple" size="sm">Available</Badge>
                    }
                  />

                  <div className="mt-4 space-y-2 text-xs text-gray-400">
                    {quiz.time_limit && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-indigo-400" />
                        <span>{t('student_pages.quizzes.time_limit', { time: quiz.time_limit })}</span>
                      </div>
                    )}
                    {quiz.questions?.length > 0 && (
                      <div className="flex items-center gap-2">
                        <Brain className="h-3.5 w-3.5 text-purple-400" />
                        <span>{quiz.questions.length} {t('student_pages.quizzes.questions')}</span>
                      </div>
                    )}
                    {isCompleted && attempt && (
                      <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium">
                        Score: {attempt.score ?? '—'} ({attempt.percentage ?? 0}%)
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    {isCompleted ? (
                      <Button variant="secondary" size="sm" className="w-full" disabled>
                        <Lock className="h-3.5 w-3.5 mr-2" />
                        {t('student_pages.quizzes.completed', { score: attempt?.percentage ?? 0 })}
                      </Button>
                    ) : (
                      <Link to={`/student/quizzes/${quiz.id}/take`}>
                        <Button size="sm" className="w-full">
                          {t('student_pages.quizzes.start')}
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
