import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase';
import { Badge } from '../../ui/Badge';
import { BookOpen } from 'lucide-react';

export function StudentGroupsTab({ studentId }: { studentId: string }) {
  const { data: groups = [], isLoading, isError, error } = useQuery({
    queryKey: ['student-groups', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_members')
        .select('id, groups(*, classes(name), subjects(name))')
        .eq('student_id', studentId);
      
      if (error) throw error;
      return data || [];
    }
  });

  if (isLoading) return <div className="p-8 text-center text-gray-500">جاري التحميل...</div>;
  if (isError) return <div className="p-4 bg-red-500/10 text-red-500 text-center rounded-xl">حدث خطأ: {(error as any)?.message}</div>;
  if (groups.length === 0) return <div className="p-8 text-center text-gray-500">هذا الطالب غير مسجل في أي مجموعة حالياً</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {groups.map((membership: any) => {
        const group = membership.groups;
        if (!group) return null;
        
        return (
          <div key={membership.id} className="bg-gray-950 border border-gray-800 rounded-xl p-4 hover:border-red-900/50 transition-colors">
            <div className="flex justify-between items-start mb-3">
              <div>
                <Badge variant="purple" className="mb-2">{group.classes?.name || 'Class'}</Badge>
                <h3 className="font-bold text-gray-100 text-lg">{group.name}</h3>
              </div>
              <Badge variant={group.is_active ? 'success' : 'danger'}>
                {group.is_active ? 'نشط' : 'مغلق'}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
              <BookOpen className="h-4 w-4" />
              <span>{group.subjects?.name || 'مادة عامة'}</span>
            </div>
            
            <div className="text-xs text-gray-500 border-t border-gray-800 pt-3 flex justify-between">
              <span>العام الدراسي: {group.academic_year}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
