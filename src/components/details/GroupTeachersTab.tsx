import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Select } from '../ui/Input';
import { Trash2, UserPlus } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import toast from 'react-hot-toast';

export function GroupTeachersTab({ groupId }: { groupId: string }) {
  const queryClient = useQueryClient();
  const [selectedTeacher, setSelectedTeacher] = useState('');

  const { data: members = [], isLoading: loadingMembers, isError, error: fetchError } = useQuery({
    queryKey: ['group-teachers', groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_teachers')
        .select('id, profiles(id, full_name, email, avatar_url)')
        .eq('group_id', groupId);
      if (error) throw error;
      return data || [];
    }
  });

  const { data: allTeachers = [] } = useQuery({
    queryKey: ['all-teachers-select'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'teacher')
        .order('full_name');
      if (error) throw error;
      return data || [];
    }
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!selectedTeacher) throw new Error('الرجاء اختيار مدرس');
      const { error } = await supabase
        .from('group_teachers')
        .insert([{ group_id: groupId, teacher_id: selectedTeacher }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-teachers', groupId] });
      toast.success('تم تعيين المدرس للمجموعة');
      setSelectedTeacher('');
    },
    onError: (err: any) => toast.error(err.message || 'حدث خطأ')
  });

  const removeMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase
        .from('group_teachers')
        .delete()
        .eq('id', memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-teachers', groupId] });
      toast.success('تم إزالة المدرس');
    },
    onError: (err: any) => toast.error(err.message || 'حدث خطأ')
  });

  // Filter out already enrolled teachers
  const enrolledIds = new Set(members.map((m: any) => m.profiles.id));
  const availableTeachers = allTeachers.filter(s => !enrolledIds.has(s.id));

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3 p-3 bg-gray-800/50 rounded-xl border border-gray-700">
        <div className="flex-1">
          <Select
            label="تعيين مدرس للمجموعة"
            options={availableTeachers.map(s => ({ value: s.id, label: s.full_name }))}
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            placeholder="اختر المدرس..."
          />
        </div>
        <Button 
          onClick={() => addMutation.mutate()} 
          loading={addMutation.isPending}
          disabled={!selectedTeacher}
          leftIcon={<UserPlus className="h-4 w-4" />}
        >
          تعيين
        </Button>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {isError ? (
          <div className="p-4 text-center text-red-500 font-bold bg-red-500/10">حدث خطأ في جلب المدرسين: {fetchError?.message}</div>
        ) : loadingMembers ? (
          <div className="p-4 text-center text-gray-500">جاري التحميل...</div>
        ) : members.length === 0 ? (
          <div className="p-8 text-center text-gray-500">لا يوجد مدرسين في هذه المجموعة بعد</div>
        ) : (
          <div className="divide-y divide-gray-800">
            {members.map((m: any) => (
              <div key={m.id} className="flex items-center justify-between p-3 hover:bg-gray-800/50 transition-colors">
                <div className="flex items-center gap-3">
                  <Avatar name={m.profiles.full_name} src={m.profiles.avatar_url} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-gray-200">{m.profiles.full_name}</p>
                    <p className="text-xs text-gray-500">{m.profiles.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (confirm('هل أنت متأكد من إزالة هذا المدرس؟')) {
                      removeMutation.mutate(m.id);
                    }
                  }}
                  className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
