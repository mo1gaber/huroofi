import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, BookMarked, FileText, Download, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { Note, Group } from '../../types';

export default function TeacherNotesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [groupId, setGroupId] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const { data: groups = [] } = useQuery({
    queryKey: ['teacher-groups', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('group_teachers')
        .select('groups(id, name)')
        .eq('teacher_id', user.id);
      if (error) throw error;
      return (data?.map((d: any) => d.groups) || []) as Group[];
    },
  });

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['teacher-notes', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notes')
        .select('*, groups(name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const safeGroups = groups ?? [];
  const safeNotes = notes ?? [];

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Please select a file to upload');
      let fileUrl = '#';
      if (user) {
        const fileExt = file.name.split('.').pop();
        const filePath = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('notes').upload(filePath, file);
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from('notes').getPublicUrl(filePath);
          fileUrl = urlData.publicUrl;
        }
      }

      const { error } = await supabase.from('notes').insert([
        {
          title,
          description,
          group_id: groupId,
          teacher_id: user?.id,
          file_url: fileUrl,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-notes'] });
      toast.success('Study note published');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to upload note');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-notes'] });
      toast.success('Note deleted');
      setDeletingNote(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete note');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setTitle('');
    setDescription('');
    setGroupId('');
    setFile(null);
  };

  return (
    <AppShell title="Classroom PDF & Study Notes">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Study Materials & Notes</h1>
            <p className="text-sm text-gray-500">Upload PDF documents, handouts, and course materials for students.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Upload PDF Note
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeNotes.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No study notes uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeNotes.map((note) => (
              <Card key={note.id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="purple" size="sm">{note.groups?.name || 'Group'}</Badge>
                    <button onClick={() => setDeletingNote(note)} className="p-1 text-gray-400 hover:text-red-400 rounded">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <CardHeader
                    title={note.title}
                    subtitle={note.description || ''}
                    icon={<BookMarked className="h-5 w-5" />}
                  />
                </div>
                <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between text-xs">
                  <span className="text-gray-500">{formatDate(note.created_at)}</span>
                  <a
                    href={note.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-indigo-400 hover:underline font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Upload Course PDF Note"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={uploadMutation.isPending} onClick={() => uploadMutation.mutate()}>
                Publish Material
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Material Title" placeholder="e.g. أوزان الأفعال Worksheet PDF" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input label="Description" placeholder="Brief note summary..." value={description} onChange={(e) => setDescription(e.target.value)} />
            <Select
              label="Target Group"
              options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Select group..."
            />
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Select File (PDF / Document)</label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-800 file:text-indigo-400 hover:file:bg-gray-700 cursor-pointer"
              />
            </div>
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingNote}
          onClose={() => setDeletingNote(null)}
          onConfirm={() => deletingNote && deleteMutation.mutate(deletingNote.id)}
          title="Delete Note"
          message="Are you sure you want to remove this PDF note?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
