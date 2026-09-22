import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Bell } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Textarea, Select } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { NotificationType, Profile } from '../../types';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const [recipientId, setRecipientId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<NotificationType>('general');

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ['students-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name').eq('role', 'student');
      if (error) throw error;
      return (data as Profile[]) || [];
    },
  });

  const safeStudents = students ?? [];
  const safeNotifications = notifications ?? [];

  const sendMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('notifications').insert([
        { user_id: recipientId, title, body, type },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      toast.success('Notification sent!');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to send notification');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setTitle('');
    setBody('');
    setRecipientId('');
  };

  return (
    <AppShell title="Notifications Center">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Push Notifications</h1>
            <p className="text-sm text-gray-500">Send direct push notifications and view sent logs.</p>
          </div>
          <Button leftIcon={<Send className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Send Notification
          </Button>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : safeNotifications.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No notifications sent yet.</p>
        ) : (
          <div className="space-y-3">
            {safeNotifications.map((notif) => (
              <Card key={notif.id} padding="sm" className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 mt-1">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-200">{notif.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{notif.body}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      To: <span className="text-indigo-400">{notif.profiles?.full_name || 'User'}</span> • {formatDate(notif.created_at)}
                    </p>
                  </div>
                </div>
                <Badge variant="purple" size="sm">{notif.type}</Badge>
              </Card>
            ))}
          </div>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Send Push Notification"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={sendMutation.isPending} onClick={() => sendMutation.mutate()}>
                Send Now
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Select
              label="Recipient Student"
              options={safeStudents.map((s) => ({ value: s.id, label: s.full_name }))}
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              placeholder="Select student..."
            />
            <Input label="Notification Title" placeholder="e.g. Homework Reminder" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea label="Message Body" placeholder="Message content..." value={body} onChange={(e) => setBody(e.target.value)} />
            <Select
              label="Category Type"
              options={[
                { value: 'general', label: 'General Announcement' },
                { value: 'assignment', label: 'Assignment Uploaded' },
                { value: 'quiz', label: 'Quiz Available' },
                { value: 'grade', label: 'Grades Published' },
              ]}
              value={type}
              onChange={(e) => setType(e.target.value as NotificationType)}
            />
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}
