import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, ClipboardCheck, ChevronRight, Calendar, Clock, CheckCircle, XCircle, BookOpen, ArrowLeft, FileText } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader, StatCard } from '../../components/ui/Card';
import { CardSkeleton, TableSkeleton } from '../../components/ui/Spinner';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';
import { TeacherCheckInCard } from '../../components/teacher/TeacherCheckInCard';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { DAY_NAMES, DAY_NAMES_AR, formatTime } from '../../utils';
import toast from 'react-hot-toast';
import type { AttendanceStatus } from '../../types';

type View = 'groups' | 'group_detail';

export default function TeacherDashboard() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>('groups');
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [activeSession, setActiveSession] = useState<any>(null); // { scheduleId, date }
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [lectureNotes, setLectureNotes] = useState('');

  // Fetch all groups assigned to this teacher
  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['teacher-assigned-groups', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('group_teachers')
        .select('*, groups(*, classes(name), subjects(name))')
        .eq('teacher_id', user.id);
      if (error) throw error;
      return (data?.map((d) => d.groups) || []) as any[];
    },
    enabled: !!user,
  });

  // Fetch students in selected group
  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ['group-students', selectedGroup?.id],
    enabled: !!selectedGroup?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_members')
        .select('profiles(*)')
        .eq('group_id', selectedGroup.id);
      if (error) throw error;
      return (data?.map((d: any) => d.profiles) || []) as any[];
    },
  });

  // Fetch schedule for selected group
  const { data: schedules = [] } = useQuery({
    queryKey: ['group-schedule', selectedGroup?.id],
    enabled: !!selectedGroup?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select('*')
        .eq('group_id', selectedGroup.id)
        .order('day_of_week')
        .order('start_time');
      if (error) throw error;
      return (data || []) as any[];
    },
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });

  // Realtime subscription to sync schedules immediately when Admin updates them
  useEffect(() => {
    const channel = supabase
      .channel('realtime:schedules:teacher-dash')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, () => {
        queryClient.invalidateQueries({ queryKey: ['group-schedule'] });
        queryClient.invalidateQueries({ queryKey: ['teacher-assigned-groups'] });
        queryClient.invalidateQueries({ queryKey: ['teacher-schedule'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Check if a schedule slot is currently active (within time window)
  const isSessionActive = (sch: any): boolean => {
    const now = new Date();
    const currentDay = now.getDay(); // 0=Sun, 1=Mon...
    if (sch.day_of_week !== currentDay) return false;

    // Parse start and end times
    const [startH, startM] = sch.start_time.split(':').map(Number);
    const [endH, endM] = sch.end_time.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  };

  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const handleOpenAttendance = async (sch: any) => {
    const date = getTodayDate();
    setActiveSession({ scheduleId: sch.id, date });
    // Pre-set all students as present
    const initialMap: Record<string, AttendanceStatus> = {};
    students.forEach((s: any) => { initialMap[s.id] = 'present'; });
    setAttendanceMap(initialMap);

    // Record the time the teacher opened the attendance sheet and load existing notes
    try {
      const { data: existingSession } = await supabase
        .from('attendance_sessions')
        .select('id, opened_at, notes')
        .eq('group_id', selectedGroup.id)
        .eq('session_date', date)
        .maybeSingle();

      if (existingSession?.notes) {
        setLectureNotes(existingSession.notes);
      } else {
        setLectureNotes('');
      }

      if (existingSession?.id) {
        // Only update opened_at if not already set (first time opening)
        if (!existingSession.opened_at) {
          await supabase.from('attendance_sessions')
            .update({ opened_at: new Date().toISOString() })
            .eq('id', existingSession.id);
        }
      } else {
        // Create session and record opened_at
        await supabase.from('attendance_sessions').insert({
          group_id: selectedGroup.id,
          teacher_id: user?.id,
          session_date: date,
          opened_at: new Date().toISOString(),
        });
      }
    } catch (e) {
      // Non-blocking - don't stop the teacher if logging fails
    }
  };

  const handleSaveAttendance = async () => {
    if (!activeSession || !selectedGroup) return;
    setSavingAttendance(true);
    try {
      const savedAt = new Date().toISOString();
      const currentNotes = lectureNotes.trim() || null;

      // Find or create session
      const { data: existingSession } = await supabase
        .from('attendance_sessions')
        .select('id')
        .eq('group_id', selectedGroup.id)
        .eq('session_date', activeSession.date)
        .maybeSingle();

      let sessionId = existingSession?.id;
      if (!sessionId) {
        const { data: newSess, error: sErr } = await supabase
          .from('attendance_sessions')
          .insert({
            group_id: selectedGroup.id,
            teacher_id: user?.id,
            session_date: activeSession.date,
            opened_at: savedAt, // fallback if opened_at wasn't recorded
            saved_at: savedAt,
            notes: currentNotes,
          })
          .select('id').single();
        if (sErr) throw sErr;
        sessionId = newSess.id;
      } else {
        // Update saved_at timestamp and notes
        await supabase.from('attendance_sessions')
          .update({
            saved_at: savedAt,
            notes: currentNotes,
          })
          .eq('id', sessionId);
      }

      // Upsert attendance records
      const rows = students.map((s: any) => ({
        session_id: sessionId,
        student_id: s.id,
        status: attendanceMap[s.id] || 'present',
      }));
      const { error: rErr } = await supabase.from('attendance_records').upsert(rows, { onConflict: 'session_id,student_id' });
      if (rErr) throw rErr;

      toast.success('✅ تم حفظ كشف الغياب!');
      setActiveSession(null);
      queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
    } catch (err: any) {
      toast.error(err.message || 'فشل الحفظ');
    } finally {
      setSavingAttendance(false);
    }
  };

  const safeGroups = groups ?? [];
  const safeStudents = students ?? [];
  const safeSchedules = schedules ?? [];

  // ── GROUPS LIST VIEW ──────────────────────────────────────
  if (view === 'groups') {
    return (
      <AppShell title="Teacher Dashboard">
        <div className="space-y-6 page-enter">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">مرحباً، {user?.full_name?.split(' ')[0]} 👋</h1>
            <p className="text-gray-500 mt-1">اختر مجموعة لعرض الطلاب والجدول</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="مجموعاتي" value={safeGroups.length} icon={<Users className="h-6 w-6" />} color="indigo" />
            <StatCard label="إجمالي الطلاب" value={safeStudents.length || '—'} icon={<BookOpen className="h-6 w-6" />} color="emerald" />
            <StatCard label="محاضرات اليوم" value={safeSchedules.filter(isSessionActive).length || '—'} icon={<Clock className="h-6 w-6" />} color="violet" />
            <StatCard label="كشف الحضور" value="QR" icon={<ClipboardCheck className="h-6 w-6" />} color="orange" />
          </div>

          {/* Teacher Check-in Card (GPS Center Attendance) */}
          <TeacherCheckInCard />

          <Card>
            <CardHeader title="مجموعاتي" icon={<Users className="h-5 w-5" />} />
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : safeGroups.length === 0 ? (
              <p className="text-gray-500 text-center py-8">لم يتم تعيينك في أي مجموعة بعد.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {safeGroups.map((grp: any) => (
                  <button
                    key={grp.id}
                    onClick={() => { setSelectedGroup(grp); setView('group_detail'); }}
                    className="p-4 rounded-xl bg-gray-800/50 border border-gray-700/60 hover:border-indigo-500/50 hover:bg-gray-800 transition-all text-left flex flex-col justify-between group"
                  >
                    <div>
                      <Badge variant="purple" size="sm" className="mb-2">{grp.classes?.name || 'مجموعة'}</Badge>
                      <h3 className="font-semibold text-gray-100">{grp.name}</h3>
                      <p className="text-xs text-gray-400 mt-1">{grp.subjects?.name || '—'}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-gray-700/40 flex items-center justify-between text-xs text-indigo-400">
                      <span>عرض التفاصيل</span>
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </AppShell>
    );
  }

  // ── GROUP DETAIL VIEW ──────────────────────────────────────
  return (
    <AppShell title={selectedGroup?.name || 'تفاصيل المجموعة'}>
      <div className="space-y-6 page-enter">

        {/* Back button */}
        <button
          onClick={() => { setView('groups'); setSelectedGroup(null); setActiveSession(null); }}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> العودة للمجموعات
        </button>

        {/* Group header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="purple" className="mb-2">{selectedGroup?.classes?.name}</Badge>
            <h1 className="text-2xl font-bold text-gray-100">{selectedGroup?.name}</h1>
            <p className="text-sm text-gray-400">{selectedGroup?.subjects?.name}</p>
          </div>
          <Button
            leftIcon={<ClipboardCheck className="h-4 w-4" />}
            onClick={() => setQrOpen(true)}
            variant="primary"
          >
            مسح QR للحضور
          </Button>
        </div>

        {/* Schedule Section */}
        <Card>
          <CardHeader title="الجدول الأسبوعي وكشف الغياب" icon={<Calendar className="h-5 w-5" />} />
          {safeSchedules.length === 0 ? (
            <p className="text-gray-500 text-center py-6 text-sm">لا يوجد جدول محدد لهذه المجموعة.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {safeSchedules.map((sch: any) => {
                const active = isSessionActive(sch);
                const isOpen = activeSession?.scheduleId === sch.id;
                return (
                  <div key={sch.id} className={`p-4 rounded-xl border transition-all ${active ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-gray-700/60 bg-gray-800/30'}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${active ? 'bg-emerald-500/20' : 'bg-gray-700/50'}`}>
                          <Calendar className={`h-4 w-4 ${active ? 'text-emerald-400' : 'text-gray-400'}`} />
                        </div>
                        <div>
                          <p className="font-medium text-gray-100">{DAY_NAMES_AR[sch.day_of_week]} ({DAY_NAMES[sch.day_of_week]})</p>
                          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" />
                            {formatTime(sch.start_time)} – {formatTime(sch.end_time)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {active && <Badge variant="success" size="sm">🟢 الآن</Badge>}
                        {!active && <Badge variant="default" size="sm">غير متاح الآن</Badge>}
                        <Button
                          size="sm"
                          variant={active ? 'primary' : 'secondary'}
                          disabled={!active}
                          onClick={() => isOpen ? setActiveSession(null) : handleOpenAttendance(sch)}
                        >
                          {isOpen ? 'إغلاق الكشف' : 'فتح كشف الغياب'}
                        </Button>
                      </div>
                    </div>

                    {/* Attendance roster for this session */}
                    {isOpen && safeStudents.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-700/40">
                        <p className="text-xs text-gray-400 mb-3">سجّل الحضور ثم اضغط حفظ</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-4">
                          {safeStudents.map((student: any) => {
                            const status = attendanceMap[student.id] || 'present';
                            return (
                              <div key={student.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-700/50">
                                <div className="flex items-center gap-2">
                                  <Avatar name={student.full_name} size="sm" />
                                  <p className="text-sm text-gray-200 truncate max-w-[120px]">{student.full_name}</p>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => setAttendanceMap(prev => ({ ...prev, [student.id]: 'present' }))}
                                    className={`p-1.5 rounded ${status === 'present' ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-600 hover:text-gray-400'}`}
                                    title="حاضر"
                                  ><CheckCircle className="h-4 w-4" /></button>
                                  <button
                                    onClick={() => setAttendanceMap(prev => ({ ...prev, [student.id]: 'absent' }))}
                                    className={`p-1.5 rounded ${status === 'absent' ? 'bg-red-500/20 text-red-400' : 'text-gray-600 hover:text-gray-400'}`}
                                    title="غائب"
                                  ><XCircle className="h-4 w-4" /></button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Lecture Explanation Notes */}
                        <div className="mb-4 bg-gray-900/90 p-3.5 rounded-xl border border-gray-700/60">
                          <label className="block text-xs font-semibold text-gray-200 mb-1.5 flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-indigo-400" />
                            <span>ما تم شرحه في المحاضرة (تقرير المدرس للأدمن):</span>
                          </label>
                          <textarea
                            rows={3}
                            value={lectureNotes}
                            onChange={(e) => setLectureNotes(e.target.value)}
                            placeholder="اكتب ما قمت بشرحه في هذه الحصة بالتفصيل، النقاط والموضوعات المغطاة..."
                            className="w-full bg-gray-800 text-sm text-gray-100 placeholder-gray-500 rounded-lg p-3 border border-gray-700 focus:outline-none focus:border-indigo-500 transition-colors"
                          />
                        </div>

                        <Button
                          onClick={handleSaveAttendance}
                          loading={savingAttendance}
                          leftIcon={<ClipboardCheck className="h-4 w-4" />}
                          className="w-full sm:w-auto"
                        >
                          حفظ كشف الغياب والتقرير
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Students List */}
        <Card>
          <CardHeader title={`الطلاب (${safeStudents.length})`} icon={<Users className="h-5 w-5" />} />
          {studentsLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : safeStudents.length === 0 ? (
            <p className="text-gray-500 text-center py-6 text-sm">لا يوجد طلاب مسجلين في هذه المجموعة.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {safeStudents.map((student: any) => (
                <div key={student.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-800/50 border border-gray-700/40">
                  <Avatar name={student.full_name} src={student.avatar_url} size="md" />
                  <div className="min-w-0">
                    <p className="font-medium text-gray-100 truncate">{student.full_name}</p>
                    <p className="text-xs text-gray-400 truncate">{student.email}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* QR Scanner */}
      <QrScannerModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        groupId={selectedGroup?.id || ''}
        sessionDate={getTodayDate()}
      />
    </AppShell>
  );
}
