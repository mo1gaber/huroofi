import { useQuery } from '@tanstack/react-query';
import { Users, FileText, Brain, BookMarked, ClipboardCheck } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { StatCard, Card, CardHeader } from '../../components/ui/Card';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Badge } from '../../components/ui/Badge';
import { Link } from 'react-router-dom';

export default function TeacherDashboard() {
  const { user } = useAuthStore();

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['teacher-assigned-groups', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('group_teachers')
        .select('*, groups(*, classes(name), subjects(name))')
        .eq('teacher_id', user.id);
      if (error) throw error;
      return (data?.map((d) => d.groups) || []) as any[];
    },
    enabled: !!user,
  });

  const safeGroups = groups ?? [];

  return (
    <AppShell title="Teacher Dashboard">
      <div className="space-y-6 page-enter">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Welcome, {user?.full_name?.split(' ')[0] || 'Teacher'}! 👋</h1>
          <p className="text-gray-500 mt-1">Here is an overview of your assigned groups and teaching tasks.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="My Groups" value={safeGroups.length} icon={<Users className="h-6 w-6" />} color="indigo" />
          <StatCard label="Active Quizzes" value={safeGroups.length ? 'Active' : '0'} icon={<Brain className="h-6 w-6" />} color="emerald" />
          <StatCard label="Assignments" value={safeGroups.length ? 'Active' : '0'} icon={<FileText className="h-6 w-6" />} color="violet" />
          <StatCard label="PDF Notes" value={safeGroups.length ? 'Active' : '0'} icon={<BookMarked className="h-6 w-6" />} color="orange" />
        </div>

        {/* Assigned Groups Grid */}
        <Card>
          <CardHeader title="My Assigned Groups" icon={<Users className="h-5 w-5" />} />
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : safeGroups.length === 0 ? (
            <p className="text-gray-500 text-center py-8">You are not assigned to any groups yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {safeGroups.map((grp: any) => (
                <div key={grp.id} className="p-4 rounded-xl bg-gray-800/50 border border-gray-700/60 flex flex-col justify-between">
                  <div>
                    <Badge variant="purple" size="sm" className="mb-2">{grp.classes?.name || 'Group'}</Badge>
                    <h3 className="font-semibold text-gray-100">{grp.name}</h3>
                    <p className="text-xs text-gray-400 mt-1">{grp.subjects?.name || grp.subject || '—'}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-700/40 flex items-center justify-between">
                    <Link to={`/teacher/attendance?groupId=${grp.id}`} className="text-xs text-indigo-400 hover:underline flex items-center gap-1 font-medium">
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Take Attendance
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
