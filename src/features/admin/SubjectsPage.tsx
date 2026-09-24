import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, BookMarked, Trash2, Eye } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { SubjectDetailModal } from '../../components/details/SubjectDetailModal';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import type { Subject } from '../../types';

export default function SubjectsPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);
  const [selectedDetailSubject, setSelectedDetailSubject] = useState<Subject | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: async () => {
      const { data, error } = await supabase.from('subjects').select('*').order('name');
      if (error) throw error;
      return (data as Subject[]) || [];
    },
  });

  const safeSubjects = subjects ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('اسم المادة مطلوب.');

      // If code is empty send null to avoid unique constraint violation
      const codeValue = code.trim() || null;

      // If code is provided, check it doesn't already exist
      if (codeValue) {
        const { data: existing } = await supabase
          .from('subjects')
          .select('id')
          .eq('code', codeValue)
          .maybeSingle();
        if (existing) throw new Error(`الكود "${codeValue}" مستخدم بالفعل في مادة أخرى.`);
      }

      const { error } = await supabase.from('subjects').insert([{
        name: name.trim(),
        code: codeValue,
        description: description.trim() || null,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      toast.success('تم إضافة المادة بنجاح ✅');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل إضافة المادة');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      toast.success('Subject deleted');
      setDeletingSubject(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete subject');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setName('');
    setCode('');
    setDescription('');
  };

  return (
    <AppShell title="Subjects Management">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Academic Subjects</h1>
            <p className="text-sm text-gray-500">Manage curriculum subjects and syllabus details.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Add Subject
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeSubjects.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No subjects found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeSubjects.map((subject) => (
              <Card
                key={subject.id}
                hover
                className="cursor-pointer"
                onClick={() => setSelectedDetailSubject(subject)}
              >
                <CardHeader
                  title={subject.name}
                  subtitle={subject.code || 'Subject Code'}
                  icon={<BookMarked className="h-5 w-5" />}
                  action={
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => setSelectedDetailSubject(subject)} className="p-1.5 text-gray-400 hover:text-indigo-400 rounded-lg">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeletingSubject(subject)} className="p-1.5 text-gray-400 hover:text-red-400 rounded-lg">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  }
                />
                {subject.description && <p className="text-sm text-gray-400 mt-2 line-clamp-2">{subject.description}</p>}
              </Card>
            ))}
          </div>
        )}

        {/* Modal: Add Subject */}
        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Add Subject"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Save Subject</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="اسم المادة *" placeholder="مثال: عربي فصحى أو Chinese Level 1" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="كود المادة (اختياري)" placeholder="مثال: MSA-101 — اتركه فاضي لو مش محتاجه" value={code} onChange={(e) => setCode(e.target.value)} />
            <Textarea label="الوصف (اختياري)" placeholder="وصف مختصر للمادة..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </Modal>

        {/* Modal: Subject Detail View */}
        <SubjectDetailModal
          open={!!selectedDetailSubject}
          onClose={() => setSelectedDetailSubject(null)}
          subject={selectedDetailSubject}
        />

        {/* Modal: Confirm Delete */}
        <ConfirmModal
          open={!!deletingSubject}
          onClose={() => setDeletingSubject(null)}
          onConfirm={() => deletingSubject && deleteMutation.mutate(deletingSubject.id)}
          title="Delete Subject"
          message="Are you sure you want to delete this subject?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
