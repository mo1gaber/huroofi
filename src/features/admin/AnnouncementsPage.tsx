import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Megaphone, Trash2, Pin } from 'lucide-react';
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
import type { Announcement, AnnouncementAudience } from '../../types';

export default function AnnouncementsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingAnn, setDeletingAnn] = useState<Announcement | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<AnnouncementAudience>('all');
  const [isPinned, setIsPinned] = useState(false);

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*, profiles(full_name)')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const safeAnnouncements = announcements ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('announcements').insert([
        {
          title,
          content,
          audience,
          is_pinned: isPinned,
          created_by: user?.id,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      toast.success('Announcement broadcasted');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create announcement');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      toast.success('Announcement removed');
      setDeletingAnn(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete announcement');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setTitle('');
    setContent('');
    setIsPinned(false);
  };

  return (
    <AppShell title="Center Announcements">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Broadcast Announcements</h1>
            <p className="text-sm text-gray-500">Publish news, notices, and updates for students and teachers.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            New Announcement
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(2)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeAnnouncements.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No announcements posted yet.</p>
        ) : (
          <div className="space-y-4">
            {safeAnnouncements.map((ann) => (
              <Card key={ann.id} hover className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 mt-1">
                      <Megaphone className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-lg text-gray-100">{ann.title}</h3>
                        {ann.is_pinned && (
                          <Badge variant="purple" size="sm">
                            <Pin className="h-3 w-3 inline mr-1" />
                            Pinned
                          </Badge>
                        )}
                        <Badge variant="default" size="sm" className="capitalize">
                          Audience: {ann.audience}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 mb-3">
                        Posted by {ann.profiles?.full_name || 'Admin'} • {formatDate(ann.created_at)}
                      </p>
                      <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">{ann.content}</p>
                    </div>
                  </div>
                  <button onClick={() => setDeletingAnn(ann)} className="p-1.5 text-gray-400 hover:text-red-400 rounded-lg">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Publish Center Announcement"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Broadcast Notice</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Title" placeholder="e.g. 🎉 مرحباً بالطلاب الجدد — Welcome New Students!" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea label="Announcement Body" placeholder="Write message for students or teachers..." value={content} onChange={(e) => setContent(e.target.value)} />
            <Select
              label="Target Audience"
              options={[
                { value: 'all', label: 'All Users (Everyone)' },
                { value: 'students', label: 'Students Only' },
                { value: 'teachers', label: 'Teachers Only' },
              ]}
              value={audience}
              onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
            />
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded border-gray-700 bg-gray-800 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <span className="text-sm text-gray-300">Pin this announcement to top of feed</span>
            </label>
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingAnn}
          onClose={() => setDeletingAnn(null)}
          onConfirm={() => deletingAnn && deleteMutation.mutate(deletingAnn.id)}
          title="Delete Announcement"
          message="Are you sure you want to remove this announcement?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
