import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Calendar, Clock, MapPin, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Select, Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import { DAY_NAMES, formatTime } from '../../utils';
import toast from 'react-hot-toast';
import type { Schedule, Group } from '../../types';

export default function SchedulesPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingSchedule, setDeletingSchedule] = useState<Schedule | null>(null);

  const [groupId, setGroupId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [room, setRoom] = useState('');

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ['admin-schedules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select('*, groups(name)')
        .order('day_of_week')
        .order('start_time');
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
  const safeSchedules = schedules ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('schedules').insert([
        { group_id: groupId, day_of_week: parseInt(dayOfWeek), start_time: startTime, end_time: endTime, room },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules'] });
      toast.success('Timetable entry created');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create schedule');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('schedules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules'] });
      toast.success('Schedule deleted');
      setDeletingSchedule(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete schedule');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setGroupId('');
    setRoom('');
  };

  const days = [1, 2, 3, 4, 5, 6, 0];

  return (
    <AppShell title="Schedules & Timetable">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Schedule Builder</h1>
            <p className="text-sm text-gray-500">Organize weekly class timetables by day and room.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Add Schedule Entry
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {days.map((dayIdx) => {
            const daySchedules = safeSchedules.filter((s) => s.day_of_week === dayIdx);
            return (
              <Card key={dayIdx} className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                  <h3 className="font-semibold text-indigo-400 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {DAY_NAMES[dayIdx]}
                  </h3>
                  <span className="text-xs text-gray-500">{daySchedules.length} Sessions</span>
                </div>
                {daySchedules.length === 0 ? (
                  <p className="text-xs text-gray-600 italic py-4 text-center">No sessions scheduled</p>
                ) : (
                  <div className="space-y-3">
                    {daySchedules.map((sch) => (
                      <div key={sch.id} className="p-3 rounded-xl bg-gray-800/50 border border-gray-800 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-gray-100">{sch.groups?.name}</p>
                          <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-indigo-400" />
                              {formatTime(sch.start_time)} - {formatTime(sch.end_time)}
                            </span>
                            {sch.room && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-emerald-400" />
                                {sch.room}
                              </span>
                            )}
                          </div>
                        </div>
                        <button onClick={() => setDeletingSchedule(sch)} className="p-1 text-gray-500 hover:text-red-400 rounded">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Add Schedule Entry"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Save Entry</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Select
              label="Group"
              options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Select group..."
            />
            <Select
              label="Day of Week"
              options={DAY_NAMES.map((name, idx) => ({ value: idx.toString(), label: name }))}
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Start Time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              <Input label="End Time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
            <Input label="Room / Classroom" placeholder="e.g. Room 101 — MSA Lab" value={room} onChange={(e) => setRoom(e.target.value)} />
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingSchedule}
          onClose={() => setDeletingSchedule(null)}
          onConfirm={() => deletingSchedule && deleteMutation.mutate(deletingSchedule.id)}
          title="Delete Schedule Entry"
          message="Are you sure you want to remove this schedule entry?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
