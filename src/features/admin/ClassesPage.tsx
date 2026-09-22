import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, BookOpen, Trash2, Edit } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import type { Class } from '../../types';

export default function ClassesPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [deletingClass, setDeletingClass] = useState<Class | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const { data: classes = [], isLoading } = useQuery({
    queryKey: ['admin-classes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as Class[]) || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingClass) {
        const { error } = await supabase
          .from('classes')
          .update({ name, description })
          .eq('id', editingClass.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('classes').insert([{ name, description }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-classes'] });
      toast.success(editingClass ? 'Class updated' : 'Class created');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to save class');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('classes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-classes'] });
      toast.success('Class deleted');
      setDeletingClass(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete class');
    },
  });

  const openModal = (cls?: Class) => {
    if (cls) {
      setEditingClass(cls);
      setName(cls.name);
      setDescription(cls.description || '');
    } else {
      setEditingClass(null);
      setName('');
      setDescription('');
    }
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditingClass(null);
    setName('');
    setDescription('');
  };

  return (
    <AppShell title="Classes Management">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Classes</h1>
            <p className="text-sm text-gray-500">Manage academic year levels & grade structures.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => openModal()}>
            Create Class
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : classes.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No classes created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {classes.map((cls) => (
              <Card key={cls.id} hover>
                <CardHeader
                  title={cls.name}
                  subtitle={cls.description || 'No description provided.'}
                  icon={<BookOpen className="h-5 w-5" />}
                  action={
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openModal(cls)}
                        className="p-1.5 text-gray-400 hover:text-indigo-400 rounded-lg"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeletingClass(cls)}
                        className="p-1.5 text-gray-400 hover:text-red-400 rounded-lg"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  }
                />
              </Card>
            ))}
          </div>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          title={editingClass ? 'Edit Class' : 'Create Class'}
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                {editingClass ? 'Update' : 'Create'}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Class Name" placeholder="e.g. Beginner (مبتدئ)" value={name} onChange={(e) => setName(e.target.value)} />
            <Textarea label="Description" placeholder="Optional description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingClass}
          onClose={() => setDeletingClass(null)}
          onConfirm={() => deletingClass && deleteMutation.mutate(deletingClass.id)}
          title="Delete Class"
          message={`Are you sure you want to delete ${deletingClass?.name}?`}
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
