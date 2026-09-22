import { useQuery } from '@tanstack/react-query';
import { Award, TrendingUp, BookOpen } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import { useTranslation } from 'react-i18next';

const gradeLabel = (score: number, max: number) => {
  const pct = (score / max) * 100;
  if (pct >= 90) return { label: 'A+', variant: 'success' as const };
  if (pct >= 80) return { label: 'A', variant: 'success' as const };
  if (pct >= 70) return { label: 'B', variant: 'info' as const };
  if (pct >= 60) return { label: 'C', variant: 'warning' as const };
  return { label: 'F', variant: 'danger' as const };
};

export default function StudentGradesPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: grades = [], isLoading } = useQuery({
    queryKey: ['student-grades', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('grades')
        .select('*, groups(name), profiles(full_name)')
        .eq('student_id', user.id)
        .order('published_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
    enabled: !!user,
  });

  const safeGrades = grades ?? [];
  const avg = safeGrades.length > 0
    ? Math.round(safeGrades.reduce((acc, g) => acc + (g.score / g.max_score) * 100, 0) / safeGrades.length)
    : 0;

  return (
    <AppShell title={t('nav.grades') || t('student_pages.grades.title')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">{t('student_pages.grades.title')}</h1>
          <p className="text-sm text-gray-500">{t('student_pages.grades.subtitle')}</p>
        </div>

        {safeGrades.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: t('student_pages.grades.avg'), value: `${avg}%`, icon: TrendingUp, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
              { label: t('student_pages.grades.total'), value: safeGrades.length, icon: BookOpen, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
              { label: 'Highest Score', value: `${Math.max(...safeGrades.map((g) => Math.round((g.score / g.max_score) * 100)))}%`, icon: Award, color: 'text-amber-400', bg: 'bg-amber-500/10' },
            ].map(({ label, value, icon: Icon, color, bg }) => (
              <Card key={label} padding="sm" className="text-center">
                <div className={`inline-flex p-2.5 rounded-xl ${bg} ${color} mb-2`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
              </Card>
            ))}
          </div>
        )}

        {isLoading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : safeGrades.length === 0 ? (
          <p className="text-gray-500 text-center py-12">{t('student_pages.grades.empty')}</p>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800">
                    {[
                      t('student_pages.grades.table.assessment'),
                      t('student_pages.grades.table.group'),
                      t('student_pages.grades.table.score'),
                      t('student_pages.grades.table.grade'),
                      t('student_pages.grades.table.published')
                    ].map((h) => (
                      <th key={h} className="text-left rtl:text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {safeGrades.map((grade) => {
                    const { label, variant } = gradeLabel(grade.score, grade.max_score);
                    const pct = Math.round((grade.score / grade.max_score) * 100);
                    return (
                      <tr key={grade.id} className="hover:bg-gray-800/40 transition-colors">
                        <td className="py-3 px-4 font-medium text-gray-200">{grade.title}</td>
                        <td className="py-3 px-4 text-gray-400">{grade.groups?.name || 'Group'}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-gray-100">{grade.score}/{grade.max_score}</span>
                            <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400">{pct}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-4"><Badge variant={variant} size="sm">{label}</Badge></td>
                        <td className="py-3 px-4 text-gray-400">{formatDate(grade.published_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
