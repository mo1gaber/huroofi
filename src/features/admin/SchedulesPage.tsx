import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Calendar, Clock, MapPin, Trash2, Edit2, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Select, Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { supabase } from '../../lib/supabase';
import { DAY_NAMES, DAY_NAMES_AR, formatTime } from '../../utils';
import toast from 'react-hot-toast';
import type { Schedule, Group } from '../../types';

export default function SchedulesPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [deletingSchedule, setDeletingSchedule] = useState<Schedule | null>(null);

  const [groupId, setGroupId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [room, setRoom] = useState('');

  // Fetch all schedules
  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ['admin-schedules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select('*, groups(id, name)')
        .order('day_of_week')
        .order('start_time');
      if (error) throw error;
      return (data as any[]) || [];
    },
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  // Fetch groups for dropdown
  const { data: groups = [] } = useQuery({
    queryKey: ['groups-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('groups').select('id, name');
      if (error) throw error;
      return (data as Group[]) || [];
    },
  });

  // Realtime subscription to automatically sync changes
  useEffect(() => {
    const channel = supabase
      .channel('realtime:schedules:admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-schedules'] });
        queryClient.invalidateQueries({ queryKey: ['teacher-schedule'] });
        queryClient.invalidateQueries({ queryKey: ['student-schedule'] });
        queryClient.invalidateQueries({ queryKey: ['group-schedule'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const safeGroups = groups ?? [];
  const safeSchedules = schedules ?? [];

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const { error } = await supabase.from('schedules').insert([payload]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['student-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['group-schedule'] });
      toast.success('✅ تم إضافة الموعد بنجاح وتحديثه للجميع!');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل إضافة الموعد');
    },
  });

  // Update Mutation (Edit Schedule)
  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const { error } = await supabase.from('schedules').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['student-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['group-schedule'] });
      toast.success('✅ تم تعديل الموعد بنجاح وتحديثه تلقائياً عند الطلاب والمدرسين!');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل تعديل الموعد');
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('schedules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['student-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['group-schedule'] });
      toast.success('✅ تم حذف الموعد وتحديث الجدول تلقائياً!');
      setDeletingSchedule(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل حذف الموعد');
    },
  });

  const openCreateModal = () => {
    setEditingSchedule(null);
    setGroupId(safeGroups[0]?.id || '');
    setDayOfWeek('1');
    setStartTime('09:00');
    setEndTime('10:30');
    setRoom('');
    setIsOpen(true);
  };

  const openEditModal = (sch: any) => {
    setEditingSchedule(sch);
    setGroupId(sch.group_id);
    setDayOfWeek(sch.day_of_week.toString());
    setStartTime(sch.start_time);
    setEndTime(sch.end_time);
    setRoom(sch.room || '');
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditingSchedule(null);
    setGroupId('');
    setRoom('');
  };

  const handleSave = () => {
    if (!groupId) {
      toast.error('يرجى اختيار المجموعة أولاً');
      return;
    }
    if (!startTime || !endTime) {
      toast.error('يرجى تحديد وقت البدء ووقت الانتهاء');
      return;
    }

    const payload = {
      group_id: groupId,
      day_of_week: parseInt(dayOfWeek),
      start_time: startTime,
      end_time: endTime,
      room: room.trim() || null,
    };

    if (editingSchedule) {
      updateMutation.mutate({ id: editingSchedule.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  // Ordered Sunday (0) to Saturday (6) or customary Egyptian week (Sat-Fri or Sun-Sat)
  const days = [0, 1, 2, 3, 4, 5, 6];

  return (
    <AppShell title="جدول المواعيد والحصص">
      <div className="space-y-6 page-enter">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
              <Calendar className="h-6 w-6 text-indigo-400" />
              <span>جدول المواعيد والحصص الأسبوعي</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              إدارة مواعيد الحصص لجميع المجموعات. أي تعديل يتم حفظه هنا ينعكس تلقائياً فوراً عند المدرسين والطلاب.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            إضافة موعد جديد للجدول
          </Button>
        </div>

        {/* Timetable Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {days.map((dayIdx) => {
            const daySchedules = safeSchedules.filter((s) => s.day_of_week === dayIdx);
            return (
              <Card key={dayIdx} className="space-y-3 border-gray-800 hover:border-gray-700/80 transition-all">
                <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                  <h3 className="font-bold text-indigo-300 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-indigo-400" />
                    <span>{DAY_NAMES_AR[dayIdx]} ({DAY_NAMES[dayIdx]})</span>
                  </h3>
                  <span className="text-xs bg-gray-800 px-2.5 py-0.5 rounded-full text-gray-300 font-mono">
                    {daySchedules.length} حصة
                  </span>
                </div>

                {daySchedules.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-5 text-center">لا توجد مواعيد مسجلة في هذا اليوم</p>
                ) : (
                  <div className="space-y-2.5">
                    {daySchedules.map((sch) => (
                      <div 
                        key={sch.id} 
                        className="p-3 rounded-xl bg-gray-800/60 border border-gray-700/60 hover:border-indigo-500/40 transition-all flex items-start justify-between gap-3 group"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-gray-100 truncate">
                            {sch.groups?.name || 'مجموعة'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-gray-400 mt-1.5 font-mono">
                            <span className="flex items-center gap-1 text-emerald-400">
                              <Clock className="h-3.5 w-3.5" />
                              {formatTime(sch.start_time)} – {formatTime(sch.end_time)}
                            </span>
                            {sch.room && (
                              <span className="flex items-center gap-1 text-amber-400">
                                <MapPin className="h-3.5 w-3.5" />
                                {sch.room}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action buttons (Edit & Delete) */}
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => openEditModal(sch)} 
                            className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                            title="تعديل الموعد"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => setDeletingSchedule(sch)} 
                            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="حذف الموعد"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {/* Create / Edit Schedule Modal */}
        <Modal
          open={isOpen}
          onClose={closeModal}
          title={editingSchedule ? 'تعديل موعد الحصة' : 'إضافة موعد جديد للجدول'}
          footer={
            <>
              <Button variant="secondary" onClick={closeModal} disabled={isSaving}>
                إلغاء
              </Button>
              <Button loading={isSaving} onClick={handleSave}>
                {editingSchedule ? 'حفظ التعديلات' : 'إضافة الموعد'}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Select
              label="المجموعة الدراسية"
              options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="اختر المجموعة..."
            />

            <Select
              label="يوم الحصة"
              options={DAY_NAMES.map((name, idx) => ({ 
                value: idx.toString(), 
                label: `${DAY_NAMES_AR[idx]} (${name})` 
              }))}
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input 
                label="وقت البدء" 
                type="time" 
                value={startTime} 
                onChange={(e) => setStartTime(e.target.value)} 
              />
              <Input 
                label="وقت الانتهاء" 
                type="time" 
                value={endTime} 
                onChange={(e) => setEndTime(e.target.value)} 
              />
            </div>

            <Input 
              label="القاعة / الفصل / المعمل (اختياري)" 
              placeholder="مثال: قاعة 1، معمل اللغات..." 
              value={room} 
              onChange={(e) => setRoom(e.target.value)} 
            />

            {editingSchedule && (
              <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-xs text-indigo-300 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>
                  عند حفظ التعديل، سيتم تحديث الموعد مباشرة في حسابات المدرسين والطلاب المنضمين لهذه المجموعة في الحال.
                </span>
              </div>
            )}
          </div>
        </Modal>

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          open={!!deletingSchedule}
          onClose={() => setDeletingSchedule(null)}
          onConfirm={() => {
            if (deletingSchedule) deleteMutation.mutate(deletingSchedule.id);
          }}
          title="حذف موعد من الجدول"
          message={`هل أنت متأكد من حذف موعد ${deletingSchedule?.groups?.name || ''}؟ سيتم حذفه من جداول المدرس والطلاب فوراً.`}
          confirmLabel="نعم، حذف الموعد"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
