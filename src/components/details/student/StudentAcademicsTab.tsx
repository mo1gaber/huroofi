import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase';
import { Brain, ClipboardList, CheckCircle, Clock, XCircle } from 'lucide-react';
import { Badge } from '../../ui/Badge';

export function StudentAcademicsTab({ studentId }: { studentId: string }) {
  const { data: quizAttempts = [], isLoading: loadingQuizzes } = useQuery({
    queryKey: ['student-quizzes', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('id, score, total_points, percentage, status, submitted_at, quizzes(title, max_attempts)')
        .eq('student_id', studentId)
        .order('submitted_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  const { data: submissions = [], isLoading: loadingSubmissions } = useQuery({
    queryKey: ['student-submissions', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('submissions')
        .select('id, score, feedback, status, submitted_at, assignments(title, max_score, due_date)')
        .eq('student_id', studentId)
        .order('submitted_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  const statusConfig: any = {
    submitted: { label: 'مسلّم', variant: 'info', icon: CheckCircle },
    graded:    { label: 'تم التقييم', variant: 'success', icon: CheckCircle },
    late:      { label: 'متأخر', variant: 'warning', icon: Clock },
    in_progress: { label: 'جارٍ', variant: 'info', icon: Clock },
    timed_out:   { label: 'انتهى الوقت', variant: 'danger', icon: XCircle },
  };

  return (
    <div className="space-y-6">
      
      {/* Quizzes Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Brain className="h-5 w-5 text-purple-400" />
          <h3 className="font-semibold text-gray-200">الاختبارات (Quizzes)</h3>
        </div>
        
        {loadingQuizzes ? (
          <div className="p-4 text-center text-gray-500">جاري التحميل...</div>
        ) : quizAttempts.length === 0 ? (
          <div className="p-4 text-center text-gray-600 bg-gray-950 rounded-xl border border-gray-800">لم يشترك في أي اختبار بعد</div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {quizAttempts.map((attempt: any) => {
              const pct = attempt.percentage ?? (attempt.total_points > 0 ? Math.round((attempt.score / attempt.total_points) * 100) : 0);
              const cfg = statusConfig[attempt.status] || statusConfig['submitted'];
              return (
                <div key={attempt.id} className="flex items-center justify-between p-3 bg-gray-950 border border-gray-800 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-purple-500/10 flex items-center justify-center">
                      <Brain className="h-5 w-5 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-200">{attempt.quizzes?.title}</p>
                      <p className="text-xs text-gray-500">
                        {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleDateString('ar-EG') : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    {attempt.score !== null && attempt.total_points ? (
                      <p className={`font-bold text-lg ${pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                        {attempt.score}/{attempt.total_points}
                      </p>
                    ) : null}
                    <Badge variant={cfg.variant} size="sm">{cfg.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Assignments Section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <ClipboardList className="h-5 w-5 text-blue-400" />
          <h3 className="font-semibold text-gray-200">الواجبات (Assignments)</h3>
        </div>

        {loadingSubmissions ? (
          <div className="p-4 text-center text-gray-500">جاري التحميل...</div>
        ) : submissions.length === 0 ? (
          <div className="p-4 text-center text-gray-600 bg-gray-950 rounded-xl border border-gray-800">لم يسلّم أي واجب بعد</div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {submissions.map((sub: any) => {
              const cfg = statusConfig[sub.status] || statusConfig['submitted'];
              return (
                <div key={sub.id} className="flex items-center justify-between p-3 bg-gray-950 border border-gray-800 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <ClipboardList className="h-5 w-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-200">{sub.assignments?.title}</p>
                      <p className="text-xs text-gray-500">
                        تسليم: {sub.submitted_at ? new Date(sub.submitted_at).toLocaleDateString('ar-EG') : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    {sub.score !== null && sub.assignments?.max_score ? (
                      <p className={`font-bold ${(sub.score / sub.assignments.max_score) >= 0.75 ? 'text-emerald-400' : (sub.score / sub.assignments.max_score) >= 0.5 ? 'text-amber-400' : 'text-red-400'}`}>
                        {sub.score}/{sub.assignments.max_score}
                      </p>
                    ) : null}
                    <Badge variant={cfg.variant} size="sm">{cfg.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
