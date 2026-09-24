import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, CheckCircle, XCircle, Clock, Save } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import type { AttendanceStatus, Group, Profile } from '../../types';

export default function TeacherAttendancePage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});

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

  const safeGroups = groups ?? [];

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['group-members-attendance', selectedGroup],
    enabled: !!selectedGroup,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_members')
        .select('profiles(*)')
        .eq('group_id', selectedGroup);
      if (error) throw error;
      return (data?.map((d: any) => d.profiles) || []) as Profile[];
    },
  });

  const safeStudents = students ?? [];

  const saveAttendanceMutation = useMutation({
    mutationFn: async () => {
      if (!selectedGroup) throw new Error('Please select a group first');
      // Create session
      let sessionId = null;
      const { data: existingSession } = await supabase
        .from('attendance_sessions')
        .select('id')
        .eq('group_id', selectedGroup)
        .eq('session_date', selectedDate)
        .maybeSingle();

      if (existingSession) {
        sessionId = existingSession.id;
      } else {
        const { data: newSession, error: sErr } = await supabase
          .from('attendance_sessions')
          .insert([{ group_id: selectedGroup, teacher_id: user?.id, session_date: selectedDate }])
          .select('id')
          .single();
        if (sErr) throw sErr;
        sessionId = newSession.id;
      }

      // Upsert records
      const recordRows = safeStudents.map((std) => ({
        session_id: sessionId,
        student_id: std.id,
        status: attendanceMap[std.id] || 'present',
      }));

      const { error: rErr } = await supabase.from('attendance_records').upsert(recordRows);
      if (rErr) throw rErr;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
      toast.success('Attendance session saved successfully!');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to save attendance');
    },
  });

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  return (
    <AppShell title="Take Class Attendance">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
              <ClipboardCheck className="h-6 w-6 text-indigo-400" />
              Class Attendance Register
            </h1>
            <p className="text-sm text-gray-500">Record daily student attendance for your assigned groups.</p>
          </div>
          {selectedGroup && safeStudents.length > 0 && (
            <Button
              leftIcon={<Save className="h-4 w-4" />}
              loading={saveAttendanceMutation.isPending}
              onClick={() => saveAttendanceMutation.mutate()}
            >
              Save Register
            </Button>
          )}
        </div>

        {/* Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-900 p-4 rounded-xl border border-gray-800">
          <Select
            label="Select Group Section"
            options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            placeholder="Choose study group..."
          />
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">Session Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none"
            />
          </div>
        </div>

        {!selectedGroup ? (
          <p className="text-gray-500 text-center py-12">Select a group section to take attendance.</p>
        ) : isLoading ? (
          <TableSkeleton rows={5} cols={3} />
        ) : safeStudents.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No enrolled students in this group.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeStudents.map((student) => {
              const currentStatus = attendanceMap[student.id] || 'present';
              return (
                <Card key={student.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-100">{student.full_name}</p>
                    <p className="text-xs text-gray-500">{student.email}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleStatusChange(student.id, 'present')}
                      className={`p-2 rounded-lg transition-colors ${
                        currentStatus === 'present' ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-500 hover:text-gray-300'
                      }`}
                      title="Present"
                    >
                      <CheckCircle className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleStatusChange(student.id, 'late')}
                      className={`p-2 rounded-lg transition-colors ${
                        currentStatus === 'late' ? 'bg-amber-500/20 text-amber-400' : 'text-gray-500 hover:text-gray-300'
                      }`}
                      title="Late"
                    >
                      <Clock className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleStatusChange(student.id, 'absent')}
                      className={`p-2 rounded-lg transition-colors ${
                        currentStatus === 'absent' ? 'bg-red-500/20 text-red-400' : 'text-gray-500 hover:text-gray-300'
                      }`}
                      title="Absent"
                    >
                      <XCircle className="h-5 w-5" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
