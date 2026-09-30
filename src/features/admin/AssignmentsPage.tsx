import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, FileText, Calendar, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Textarea, Select } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { Assignment, Group } from '../../types';

export default function AssignmentsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingAssignment, setDeletingAssignment] = useState<Assignment | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [groupId, setGroupId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [maxScore, setMaxScore] = useState('100');
  const [file, setFile] = useState<File | null>(null);

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ['admin-assignments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('assignments')
        .select('*, groups(name), profiles(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['groups-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('groups').select('id, name');
      if (error) throw error;
      return (data as Group[]) || [];
    },
  });

  const safeGroups = groups ?? [];
  const safeAssignments = assignments ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      let fileUrl = null;
      if (file && user) {
        const fileExt = file.name.split('.').pop() || 'pdf';
        const cleanName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
        const filePath = `${user.id}/${cleanName}`;
        const { error: uploadError } = await supabase.storage.from('assignments').upload(filePath, file, { upsert: true });
        if (uploadError) {
          throw new Error(`خطأ في رفع الملف: ${uploadError.message}`);
        }
        const { data: urlData } = supabase.storage.from('assignments').getPublicUrl(filePath);
        fileUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('assignments').insert([
        {
          title,
          description,
          group_id: groupId,
          teacher_id: user?.id,
          due_date: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + 86400000 * 7).toISOString(),
          max_score: parseInt(maxScore) || 100,
          file_url: fileUrl,
          is_published: true,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-assignments'] });
      toast.success('Assignment created');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create assignment');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('assignments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-assignments'] });
      toast.success('Assignment deleted');
      setDeletingAssignment(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete assignment');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setTitle('');
    setDescription('');
    setGroupId('');
    setDueDate('');
    setFile(null);
  };

  return (
    <AppShell title="Assignments Management">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Assignments & Tasks</h1>
            <p className="text-sm text-gray-500">Create, publish, and track homework tasks for groups.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Create Assignment
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeAssignments.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No assignments created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeAssignments.map((asg) => (
              <Card key={asg.id} hover className="flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="purple" size="sm">{asg.groups?.name || 'Group'}</Badge>
                    <button onClick={() => setDeletingAssignment(asg)} className="p-1 text-gray-400 hover:text-red-400 rounded">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <CardHeader
                    title={asg.title}
                    subtitle={asg.description || 'No instructions provided.'}
                    icon={<FileText className="h-5 w-5" />}
                  />
                </div>
                <div className="pt-3 border-t border-gray-800 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                    Due: {formatDate(asg.due_date)}
                  </span>
                  <span className="font-semibold text-gray-400">Max Score: {asg.max_score} pts</span>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          closeOnOverlayClick={false}
          title="Create New Assignment"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Publish Task</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Title" placeholder="e.g. أوزان الأفعال (Verb Patterns)" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea label="Instructions" placeholder="Task requirements, reading materials..." value={description} onChange={(e) => setDescription(e.target.value)} />
            <Select
              label="Assigned Group"
              options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Select group..."
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              <Input label="Max Score" type="number" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Attach File (PDF / Doc)</label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-800 file:text-indigo-400 hover:file:bg-gray-700 cursor-pointer"
              />
            </div>
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingAssignment}
          onClose={() => setDeletingAssignment(null)}
          onConfirm={() => deletingAssignment && deleteMutation.mutate(deletingAssignment.id)}
          title="Delete Assignment"
          message="Are you sure you want to delete this assignment?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
