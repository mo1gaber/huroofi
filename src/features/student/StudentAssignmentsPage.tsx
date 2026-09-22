import { useQuery } from '@tanstack/react-query';
import { FileText, Download, Calendar } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import { useTranslation } from 'react-i18next';

export default function StudentAssignmentsPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ['student-assignments-list', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase.from('group_members').select('group_id').eq('student_id', user.id);
      const myGroupIds = memberData?.map((m: any) => m.group_id) || [];
      if (myGroupIds.length === 0) return [];

      const { data, error } = await supabase
        .from('assignments')
        .select('*, groups(name)')
        .in('group_id', myGroupIds)
        .order('due_date', { ascending: true });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const safeAssignments = assignments ?? [];

  const upcoming = safeAssignments.filter((a) => a.due_date && new Date(a.due_date) >= new Date());
  const past = safeAssignments.filter((a) => !a.due_date || new Date(a.due_date) < new Date());

  const AssignmentCard = ({ assignment }: { assignment: any }) => {
    const isPast = assignment.due_date && new Date(assignment.due_date) < new Date();
    const dueDate = assignment.due_date ? new Date(assignment.due_date) : null;
    const daysLeft = dueDate ? Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null;

    return (
      <Card hover>
        <CardHeader
          title={assignment.title}
          subtitle={assignment.groups?.name || 'Group'}
          icon={<FileText className="h-5 w-5" />}
          action={
            isPast
              ? <Badge variant="default" size="sm">Past</Badge>
              : daysLeft !== null && daysLeft <= 3
              ? <Badge variant="danger" size="sm">Due Soon</Badge>
              : <Badge variant="success" size="sm">Open</Badge>
          }
        />
        {assignment.description && (
          <p className="text-sm text-gray-400 mt-2">{assignment.description}</p>
        )}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-gray-500">
            {assignment.due_date && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                {t('student_pages.assignments.due')} {formatDate(assignment.due_date)}
              </span>
            )}
            <span>Max Score: {assignment.max_score}</span>
          </div>

          {assignment.file_url && (
            <a
              href={assignment.file_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs text-indigo-400 hover:underline font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              Attachment
            </a>
          )}
        </div>
      </Card>
    );
  };

  return (
    <AppShell title={t('nav.assignments')}>
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">{t('student_pages.assignments.title')}</h1>
          <p className="text-sm text-gray-500">{t('student_pages.assignments.subtitle')}</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeAssignments.length === 0 ? (
          <p className="text-gray-500 text-center py-12">{t('student_pages.assignments.empty_upcoming')}</p>
        ) : (
          <div className="space-y-8">
            {upcoming.length > 0 && (
              <div>
                <h2 className="text-base font-semibold text-gray-200 mb-3">{t('student_pages.assignments.upcoming')} ({upcoming.length})</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {upcoming.map((a) => <AssignmentCard key={a.id} assignment={a} />)}
                </div>
              </div>
            )}

            {past.length > 0 && (
              <div>
                <h2 className="text-base font-semibold text-gray-400 mb-3">{t('student_pages.assignments.past')} ({past.length})</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-75">
                  {past.map((a) => <AssignmentCard key={a.id} assignment={a} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
