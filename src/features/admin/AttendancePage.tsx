import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, ClipboardList, CheckCircle, XCircle, Clock, QrCode } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { TableSkeleton } from '../../components/ui/Spinner';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { Group, AttendanceStatus } from '../../types';

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);

  const { data: groups = [] } = useQuery({
    queryKey: ['groups-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('groups').select('id, name');
      if (error) throw error;
      return (data as Group[]) || [];
    },
  });

  const safeGroups = groups ?? [];

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['admin-attendance', selectedGroup, selectedDate],
    queryFn: async () => {
      let query = supabase
        .from('attendance_sessions')
        .select('id, session_date, groups(name), attendance_records(id, status, student_id, profiles(full_name))')
        .eq('session_date', selectedDate);
      if (selectedGroup) query = query.eq('group_id', selectedGroup);
      const { data, error } = await query;
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  // Flatten sessions → records for rendering
  const safeAttendance = sessions.flatMap((s: any) =>
    (s.attendance_records || []).map((r: any) => ({
      ...r,
      groupName: s.groups?.name || '—',
      sessionDate: s.session_date,
    }))
  );

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AttendanceStatus }) => {
      const { error } = await supabase.from('attendance_records').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
      toast.success('تم تحديث الحضور');
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل التحديث');
    },
  });

  const handleQrClose = () => {
    setQrScannerOpen(false);
    queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
  };

  return (
    <AppShell title="Attendance Tracking">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">سجل الحضور والغياب</h1>
            <p className="text-sm text-gray-500">راقب حضور الطلاب وتأخرهم وغيابهم حسب التاريخ.</p>
          </div>
          <Button
            leftIcon={<QrCode className="h-4 w-4" />}
            onClick={() => {
              if (!selectedGroup) {
                toast.error('اختر مجموعة أولاً قبل مسح الباركود');
                return;
              }
              setQrScannerOpen(true);
            }}
          >
            مسح باركود الحضور
          </Button>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-gray-900 p-4 rounded-xl border border-gray-800">
          <div className="w-full sm:w-64">
            <Select
              label="فلترة حسب المجموعة"
              options={[{ value: '', label: 'كل المجموعات' }, ...safeGroups.map((g) => ({ value: g.id, label: g.name }))]}
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="block text-xs font-medium text-gray-300 mb-1">تاريخ الحصة</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : safeAttendance.length === 0 ? (
          <Card className="text-center py-12 text-gray-500">
            <ClipboardList className="h-10 w-10 mx-auto text-gray-600 mb-2" />
            <p>لا توجد سجلات حضور لهذه الاختيارات.</p>
            <p className="text-xs mt-1">استخدم زر "مسح باركود الحضور" لإضافة حضور الطلاب.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeAttendance.map((record) => (
              <Card key={record.id} className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-100">{record.profiles?.full_name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{record.groupName}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => updateMutation.mutate({ id: record.id, status: 'present' })}
                    className={`p-2 rounded-lg transition-colors ${
                      record.status === 'present' ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-500 hover:text-gray-300'
                    }`}
                    title="حاضر"
                  >
                    <CheckCircle className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => updateMutation.mutate({ id: record.id, status: 'late' })}
                    className={`p-2 rounded-lg transition-colors ${
                      record.status === 'late' ? 'bg-amber-500/20 text-amber-400' : 'text-gray-500 hover:text-gray-300'
                    }`}
                    title="متأخر"
                  >
                    <Clock className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => updateMutation.mutate({ id: record.id, status: 'absent' })}
                    className={`p-2 rounded-lg transition-colors ${
                      record.status === 'absent' ? 'bg-red-500/20 text-red-400' : 'text-gray-500 hover:text-gray-300'
                    }`}
                    title="غائب"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* QR Scanner Modal */}
      <QrScannerModal
        open={qrScannerOpen}
        onClose={handleQrClose}
        groupId={selectedGroup}
        sessionDate={selectedDate}
      />
    </AppShell>
  );
}
