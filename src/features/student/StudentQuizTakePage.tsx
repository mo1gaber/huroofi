import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Clock, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import type { Quiz, Question } from '../../types';
import { useTranslation } from 'react-i18next';

export default function StudentQuizTakePage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; percentage: number } | null>(null);

  // Fetch Quiz & Questions
  const { data: quizData, isLoading } = useQuery({
    queryKey: ['student-quiz-take', quizId],
    queryFn: async () => {
      if (!quizId) return null;
      const { data, error } = await supabase
        .from('quizzes')
        .select('*, questions(*)')
        .eq('id', quizId)
        .single();
      if (error) throw error;
      return data as Quiz & { questions: Question[] };
    },
    enabled: !!quizId,
  });

  const questions = quizData?.questions || [];
  const currentQ = questions[currentIdx];

  // Timer countdown
  useEffect(() => {
    if (!quizData?.time_limit || isSubmitted) return;
    const initialSeconds = quizData.time_limit * 60;
    setTimeLeft(initialSeconds);

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [quizData, isSubmitted]);

  const selectAnswer = (questionId: string, answer: string) => {
    if (isSubmitted) return;
    setUserAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const submitQuizMutation = useMutation({
    mutationFn: async () => {
      if (!quizData) return;

      let score = 0;
      let totalPoints = 0;

      questions.forEach((q) => {
        totalPoints += q.points || 1;
        const ans = userAnswers[q.id];
        if (ans === q.correct_answer) {
          score += q.points || 1;
        }
      });

      const percentage = totalPoints > 0 ? (score / totalPoints) * 100 : 0;

      if (user) {
        const { error } = await supabase.from('quiz_attempts').insert([
          {
            quiz_id: quizData.id,
            student_id: user.id,
            submitted_at: new Date().toISOString(),
            score,
            total_points: totalPoints,
            percentage,
            status: 'submitted',
          },
        ]);
        if (error) throw error;
      }

      setResult({ score, total: totalPoints, percentage });
      setIsSubmitted(true);
    },
    onSuccess: () => {
      toast.success(t('student_pages.quizzes.take.submit') + '!');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to submit quiz');
    },
  });

  const handleAutoSubmit = () => {
    toast.error('Time expired! Submitting your answers...');
    submitQuizMutation.mutate();
  };

  if (isLoading) {
    return (
      <AppShell title="Taking Quiz">
        <div className="flex justify-center items-center py-24">
          <Spinner size="lg" />
        </div>
      </AppShell>
    );
  }

  if (!quizData) {
    return (
      <AppShell title={t('student_pages.quizzes.title')}>
        <div className="text-center py-24 space-y-4">
          <p className="text-gray-400">Quiz not found or has been removed.</p>
          <Button onClick={() => navigate('/student/quizzes')}>{t('student_pages.quizzes.take.return')}</Button>
        </div>
      </AppShell>
    );
  }

  if (isSubmitted && result) {
    return (
      <AppShell title={t('student_pages.quizzes.title')}>
        <div className="max-w-md mx-auto py-12 page-enter">
          <Card className="text-center space-y-6 p-8">
            <div className="p-4 rounded-full bg-emerald-500/10 text-emerald-400 inline-block">
              <CheckCircle2 className="h-12 w-12" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-100">{t('student_pages.quizzes.completed', { score: result.percentage.toFixed(1) })}</h2>
              <p className="text-sm text-gray-400 mt-1">{quizData.title}</p>
            </div>

            <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800 space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('student_pages.grades.avg')}</p>
              <p className="text-4xl font-bold text-emerald-400">
                {result.score} / {result.total}
              </p>
              <p className="text-sm font-semibold text-indigo-400">{result.percentage.toFixed(1)}%</p>
            </div>

            <Button className="w-full" onClick={() => navigate('/student/quizzes')}>
              {t('student_pages.quizzes.take.return')}
            </Button>
          </Card>
        </div>
      </AppShell>
    );
  }

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <AppShell title={`Quiz: ${quizData.title}`}>
      <div className="max-w-2xl mx-auto space-y-6 page-enter">
        {/* Quiz Header & Timer */}
        <div className="flex items-center justify-between bg-gray-900 p-4 rounded-xl border border-gray-800">
          <div>
            <h2 className="font-bold text-gray-100">{quizData.title}</h2>
            <p className="text-xs text-gray-500">
              {t('student_pages.quizzes.take.question', { current: currentIdx + 1, total: questions.length })}
            </p>
          </div>

          {timeLeft !== null && (
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-mono font-bold ${
              timeLeft < 180 ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse' : 'bg-gray-800 border-gray-700 text-indigo-400'
            }`}>
              <Clock className="h-4 w-4" />
              {formatTimer(timeLeft)}
            </div>
          )}
        </div>

        {/* Current Question Card */}
        {currentQ ? (
          <Card className="space-y-6 p-6">
            <div>
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                Question {currentIdx + 1} ({currentQ.points || 1} Pt)
              </span>
              <p className="text-lg font-semibold text-gray-100 mt-2 leading-relaxed">
                {currentQ.question_text}
              </p>
            </div>

            {/* Options */}
            <div className="space-y-3">
              {currentQ.options?.map((opt: any) => {
                const isSelected = userAnswers[currentQ.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => selectAnswer(currentQ.id, opt.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                        : 'bg-gray-900 border-gray-800 hover:border-gray-700 text-gray-300'
                    }`}
                  >
                    <span className="text-sm font-medium">{opt.text}</span>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      isSelected ? 'border-indigo-500 bg-indigo-500' : 'border-gray-600'
                    }`}>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Navigation controls */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-800">
              <Button
                variant="secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((prev) => prev - 1)}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                {t('student_pages.quizzes.take.prev')}
              </Button>

              {currentIdx < questions.length - 1 ? (
                <Button
                  onClick={() => setCurrentIdx((prev) => prev + 1)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {t('student_pages.quizzes.take.next')}
                </Button>
              ) : (
                <Button
                  loading={submitQuizMutation.isPending}
                  onClick={() => submitQuizMutation.mutate()}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  {t('student_pages.quizzes.take.submit')}
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <p className="text-gray-500 text-center py-12">No questions available in this quiz.</p>
        )}
      </div>
    </AppShell>
  );
}
