import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, ClipboardCheck, ChevronRight, Calendar, Clock, CheckCircle, 
  XCircle, BookOpen, ArrowLeft, FileText, MapPin, Sparkles, CheckCircle2,
  Eye, EyeOff, Copy, Mail, Lock, Globe, Building2
} from 'lucide-react';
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

type View = 'dashboard' | 'group_detail';

export default function TeacherDashboard() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>('dashboard');
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [qrOpen, setQrOpen] = useState(false);
  
  // Active attendance session: { scheduleId, groupId, groupName, date }
  const [activeSession, setActiveSession] = useState<any>(null);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [lectureNotes, setLectureNotes] = useState('');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  const getTodayDate = () => new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentDay = now.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat

  // Fetch teacher's today GPS check-in to verify presence at center
  const { data: todayTeacherAttendance } = useQuery({
    queryKey: ['teacher-checkin-today', user?.id, getTodayDate()],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('teacher_attendance')
        .select('*')
        .eq('teacher_id', user.id)
        .eq('date', getTodayDate())
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  // 1. Fetch all groups assigned to this teacher
  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ['teacher-assigned-groups', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('group_teachers')
        .select('*, groups(*, classes(name), subjects(name))')
        .eq('teacher_id', user.id);
      if (error) throw error;
      return (data?.map((d) => d.groups) || []).filter((g: any) => g && !g.is_archived) as any[];
    },
    enabled: !!user?.id,
  });

  const myGroupIds = useMemo(() => groups.map((g: any) => g.id), [groups]);

  // 2. Fetch all schedules across all of the teacher's groups
  const { data: allTeacherSchedules = [], isLoading: schedulesLoading } = useQuery({
    queryKey: ['teacher-all-schedules', user?.id, myGroupIds],
    enabled: !!user?.id && myGroupIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select('*, groups(*, classes(name), subjects(name))')
        .in('group_id', myGroupIds)
        .order('start_time');
      if (error) throw error;
      return (data || []) as any[];
    },
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });

  // 3. Fetch total unique students across all groups assigned to this teacher
  const { data: totalStudentsCount = 0 } = useQuery({
    queryKey: ['teacher-total-students-count', user?.id, myGroupIds],
    enabled: !!user?.id && myGroupIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_members')
        .select('student_id')
        .in('group_id', myGroupIds);
      if (error) throw error;
      const unique = new Set((data || []).map((m: any) => m.student_id));
      return unique.size;
    },
  });

  // 4. Calculate today's lectures from the schedule
  const todaySchedules = useMemo(() => {
    return allTeacherSchedules.filter((s: any) => s.day_of_week === currentDay);
  }, [allTeacherSchedules, currentDay]);

  // 5. Fetch students for the active session or selected group
  const activeGroupId = activeSession?.groupId || selectedGroup?.id;
  const { data: sessionStudents = [], isLoading: sessionStudentsLoading } = useQuery({
    queryKey: ['session-students', activeGroupId],
    enabled: !!activeGroupId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_members')
        .select('profiles(*)')
        .eq('group_id', activeGroupId);
      if (error) throw error;
      return (data?.map((d: any) => d.profiles) || []).filter(Boolean) as any[];
    },
  });

  // Realtime subscription to sync schedules immediately when Admin updates them
  useEffect(() => {
    const channel = supabase
      .channel('realtime:schedules:teacher-dash')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedules' }, () => {
        queryClient.invalidateQueries({ queryKey: ['teacher-all-schedules'] });
        queryClient.invalidateQueries({ queryKey: ['teacher-assigned-groups'] });
        queryClient.invalidateQueries({ queryKey: ['teacher-schedule'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Calculate lecture status (Live now, upcoming today, or finished)
  const getLectureStatus = (sch: any) => {
    const [startH, startM] = sch.start_time.split(':').map(Number);
    const [endH, endM] = sch.end_time.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    if (nowMinutes >= startMinutes && nowMinutes <= endMinutes) {
      return { label: '🟢 جارية الآن', badgeVariant: 'success' as const, isNow: true };
    } else if (nowMinutes < startMinutes) {
      return { label: '⏳ قادمة اليوم', badgeVariant: 'purple' as const, isNow: false };
    } else {
      return { label: '✔️ انتهت المحاضرة', badgeVariant: 'default' as const, isNow: false };
    }
  };

  // Open attendance roster for a specific schedule & group
  const handleOpenAttendance = async (sch: any, grp: any) => {
    const date = getTodayDate();
    let currentSessionId: string | null = null;
    let openedAt: string | null = null;

    // Fetch existing session notes and opened_at (order by created_at desc limit 1 to avoid multi-row error)
    try {
      const { data: existingSessions } = await supabase
        .from('attendance_sessions')
        .select('id, opened_at, saved_at, notes')
        .eq('group_id', grp.id)
        .eq('session_date', date)
        .order('created_at', { ascending: false })
        .limit(1);

      const existingSession = existingSessions?.[0];

      if (existingSession?.id) {
        currentSessionId = existingSession.id;
        openedAt = existingSession.opened_at;
        setLectureNotes(existingSession.notes || '');

        // Load previously recorded attendance if any
        const { data: records } = await supabase
          .from('attendance_records')
          .select('student_id, status')
          .eq('session_id', existingSession.id);

        if (records && records.length > 0) {
          const loadedMap: Record<string, AttendanceStatus> = {};
          records.forEach((r: any) => {
            loadedMap[r.student_id] = r.status;
          });
          setAttendanceMap(loadedMap);
        }
      } else {
        setLectureNotes('');
        setAttendanceMap({});
        // NOTE: We DO NOT insert into attendance_sessions here!
        // The lecture is only recorded when the teacher clicks "حفظ الكشف وتقرير المحاضرة".
      }
    } catch (e) {
      // Non-blocking
    }

    setActiveSession({
      sessionId: currentSessionId,
      scheduleId: sch.id,
      groupId: grp.id,
      groupName: grp.name,
      date,
      openedAt: openedAt || new Date().toISOString(),
    });
    setSelectedGroup(grp);
  };

  // Save attendance records and lecture explanation notes
  const handleSaveAttendance = async () => {
    if (!activeSession) return;
    setSavingAttendance(true);
    try {
      const savedAt = new Date().toISOString();
      const currentNotes = lectureNotes.trim() || null;

      // Find or verify session id (priority: activeSession.sessionId -> query existing)
      let sessionId = activeSession.sessionId;
      if (!sessionId) {
        const { data: existingSessions } = await supabase
          .from('attendance_sessions')
          .select('id')
          .eq('group_id', activeSession.groupId)
          .eq('session_date', activeSession.date)
          .order('created_at', { ascending: false })
          .limit(1);

        sessionId = existingSessions?.[0]?.id;
      }

      if (sessionId) {
        // ALWAYS UPDATE — NEVER INSERT DUPLICATE LECTURE
        const { error: uErr } = await supabase
          .from('attendance_sessions')
          .update({
            saved_at: savedAt,
            notes: currentNotes,
          })
          .eq('id', sessionId);
        if (uErr) throw uErr;
      } else {
        // Only if really not existing
        const { data: newSess, error: sErr } = await supabase
          .from('attendance_sessions')
          .insert({
            group_id: activeSession.groupId,
            teacher_id: user?.id,
            session_date: activeSession.date,
            opened_at: activeSession.openedAt || savedAt,
            saved_at: savedAt,
            notes: currentNotes,
          })
          .select('id')
          .single();
        if (sErr) throw sErr;
        sessionId = newSess.id;
      }

      // Upsert attendance records (حاضر فقط لمن تم مسحه بالـ QR، والباقي غائب)
      const rows = sessionStudents.map((s: any) => ({
        session_id: sessionId,
        student_id: s.id,
        status: attendanceMap[s.id] === 'present' ? 'present' : 'absent',
      }));

      if (rows.length > 0) {
        const { error: rErr } = await supabase
          .from('attendance_records')
          .upsert(rows, { onConflict: 'session_id,student_id' });
        if (rErr) throw rErr;
      }

      toast.success('✅ تم حفظ كشف الغياب وتقرير المحاضرة بنجاح!');
      setActiveSession(null);
      queryClient.invalidateQueries({ queryKey: ['admin-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['monitoring-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-lecture-monitoring'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-qr-lectures'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-lectures-detail'] });
      queryClient.invalidateQueries({ queryKey: ['report-teacher-qr'] });
    } catch (err: any) {
      toast.error(err.message || 'فشل حفظ الكشف');
    } finally {
      setSavingAttendance(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // 1. DASHBOARD VIEW (Today's Lectures + My Groups)
  // ─────────────────────────────────────────────────────────────
  if (view === 'dashboard') {
    return (
      <AppShell title="لوحة تحكم المدرس">
        <div className="space-y-6 page-enter">
          {/* Welcome Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
                <span>مرحباً، {user?.full_name?.split(' ')[0]}</span>
                <span className="text-xl">👋</span>
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                {DAY_NAMES_AR[currentDay]}، {new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard 
              label="محاضرات اليوم" 
              value={schedulesLoading ? '—' : todaySchedules.length} 
              icon={<Clock className="h-6 w-6" />} 
              color="violet" 
            />
            <StatCard 
              label="إجمالي الطلاب" 
              value={totalStudentsCount || 0} 
              icon={<Users className="h-6 w-6" />} 
              color="emerald" 
            />
            <StatCard 
              label="مجموعاتي الدراسية" 
              value={groups.length || 0} 
              icon={<BookOpen className="h-6 w-6" />} 
              color="indigo" 
            />
            <StatCard 
              label="حضور السنتر (GPS)" 
              value="تسجيل الحضور" 
              icon={<MapPin className="h-6 w-6" />} 
              color="orange" 
            />
          </div>

          {/* Teacher Check-in Card (GPS Center Attendance) */}
          <TeacherCheckInCard />

          {/* ── TODAY'S LECTURES (محاضرات اليوم) ── */}
          <Card className="border-gray-800 bg-gray-900/60">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                    <span>محاضرات اليوم</span>
                    <span className="text-xs font-normal text-violet-400 bg-violet-500/10 px-2.5 py-0.5 rounded-full font-mono">
                      {todaySchedules.length} محاضرة
                    </span>
                  </h2>
                  <p className="text-xs text-gray-400">
                    المحاضرات المجدولة لك اليوم {DAY_NAMES_AR[currentDay]} بحسب جدول الحصص
                  </p>
                </div>
              </div>
            </div>

            {schedulesLoading ? (
              <div className="space-y-3 mt-4">
                {[...Array(2)].map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : todaySchedules.length === 0 ? (
              <div className="py-12 text-center text-gray-500">
                <Calendar className="h-12 w-12 mx-auto text-gray-600 mb-3 opacity-50" />
                <p className="text-base font-semibold text-gray-300">لا توجد محاضرات مجدولة لك اليوم ☕</p>
                <p className="text-xs text-gray-500 mt-1">
                  يمكنك مراجعة مجموعاتك بالأسفل أو الاطلاع على جدول الأسبوع كاملاً.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {todaySchedules.map((sch: any) => {
                  const status = getLectureStatus(sch);
                  const grp = sch.groups;
                  const isOpen = activeSession?.scheduleId === sch.id;

                  return (
                    <div 
                      key={sch.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isOpen 
                          ? 'border-indigo-500/60 bg-indigo-950/20 shadow-lg shadow-indigo-950/30' 
                          : status.isNow
                          ? 'border-emerald-500/50 bg-emerald-950/15'
                          : 'border-gray-800 bg-gray-800/40 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div className={`p-2.5 rounded-xl shrink-0 ${status.isNow ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-800 text-gray-400'}`}>
                            <Clock className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-gray-100 text-base">{grp?.name || 'المجموعة'}</h3>
                              <Badge variant={status.badgeVariant} size="sm">{status.label}</Badge>
                              {grp?.classes?.name && (
                                <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded">
                                  {grp.classes.name}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 mt-1.5 font-mono">
                              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                                <Clock className="h-3.5 w-3.5" />
                                {formatTime(sch.start_time)} – {formatTime(sch.end_time)}
                              </span>
                              {sch.room && (
                                <span className="flex items-center gap-1 text-amber-400">
                                  <MapPin className="h-3.5 w-3.5" />
                                  {sch.room}
                                </span>
                              )}
                              {grp?.subjects?.name && (
                                <span className="text-gray-400">
                                  المادة: {grp.subjects.name}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <Button
                            size="sm"
                            variant={isOpen ? 'secondary' : status.isNow ? 'primary' : 'secondary'}
                            leftIcon={<ClipboardCheck className="h-4 w-4" />}
                            onClick={() => handleOpenAttendance(sch, grp)}
                          >
                            {isOpen ? 'إغلاق الكشف' : 'فتح كشف الغياب والتقرير'}
                          </Button>
                        </div>
                      </div>

                      {/* ── EXPANDED ATTENDANCE ROSTER & REPORT ── */}
                      {isOpen && (
                        <div className="mt-5 pt-5 border-t border-gray-700/60 space-y-4 animate-in fade-in duration-200">
                          {/* Online vs Offline Attendance Banner */}
                          {grp.is_online ? (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30">
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
                                  <Globe className="h-5 w-5" />
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
                                    <span>محاضرة أونلاين (عن بعد) 🌐 — تسجيل يدوي بدون QR</span>
                                  </p>
                                  <p className="text-[11px] text-gray-400 mt-0.5">
                                    سجّل حضور الطلاب مباشرةً بالضغط على حاضر أو غائب لكل طالب.
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const map: Record<string, AttendanceStatus> = {};
                                    sessionStudents.forEach((s: any) => { map[s.id] = 'present'; });
                                    setAttendanceMap(map);
                                    toast.success('تم تحضير جميع الطلاب حاضر ✅');
                                  }}
                                  className="text-xs bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30 border border-emerald-500/30 px-3 py-1.5 rounded-lg font-medium transition-colors"
                                >
                                  تحضير الكل حاضر ✅
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const map: Record<string, AttendanceStatus> = {};
                                    sessionStudents.forEach((s: any) => { map[s.id] = 'absent'; });
                                    setAttendanceMap(map);
                                  }}
                                  className="text-xs bg-red-600/20 text-red-300 hover:bg-red-600/30 border border-red-500/30 px-3 py-1.5 rounded-lg font-medium transition-colors"
                                >
                                  تحديد الكل غائب ❌
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30">
                              <div>
                                <p className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                                  <Sparkles className="h-4 w-4 text-indigo-400" />
                                  <span>تسجيل الحضور: حصرياً عبر مسح QR كود الطلاب (سنتر)</span>
                                </p>
                                <p className="text-[11px] text-gray-400 mt-0.5">
                                  وجّه الكاميرا نحو باركود بطاقة الطالب، وسيتم تحويل حالته فوراً إلى حاضر ✅
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="primary"
                                leftIcon={<Sparkles className="h-4 w-4" />}
                                onClick={() => { setSelectedGroup(grp); setQrOpen(true); }}
                                className="shrink-0 shadow-lg shadow-indigo-900/30"
                              >
                                فتح كاميرا مسح الـ QR
                              </Button>
                            </div>
                          )}

                          {/* Scanned / Attended stats summary */}
                          <div className="flex items-center justify-between text-xs text-gray-400 px-1 font-mono">
                            <span>
                              الطلاب الحاضرين: <b className="text-emerald-400 font-bold">{Object.values(attendanceMap).filter(st => st === 'present').length}</b> من أصل <b>{sessionStudents.length}</b>
                            </span>
                            <span className="text-[11px] text-gray-500">
                              {grp.is_online ? '(المحددون باللون الأخضر = حاضر)' : '(غير الممسوحين يُعتبرون غائبين تلقائياً)'}
                            </span>
                          </div>

                          {sessionStudentsLoading ? (
                            <TableSkeleton rows={3} cols={3} />
                          ) : sessionStudents.length === 0 ? (
                            <p className="text-xs text-gray-500 py-4 text-center">لا يوجد طلاب مسجلين في هذه المجموعة.</p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {sessionStudents.map((std: any) => {
                                const isPresent = attendanceMap[std.id] === 'present';
                                return (
                                  <div 
                                    key={std.id} 
                                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                                      isPresent 
                                        ? 'bg-emerald-950/20 border-emerald-500/40 shadow-sm shadow-emerald-950/30' 
                                        : 'bg-gray-900/80 border-gray-800'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <Avatar name={std.full_name} src={std.avatar_url} size="sm" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-200 truncate">{std.full_name}</p>
                                        <span className={`text-[10px] font-mono ${isPresent ? 'text-emerald-400 font-bold' : 'text-gray-500'}`}>
                                          {isPresent 
                                            ? (grp.is_online ? 'حاضر (أونلاين) ✅' : 'حاضر (مسح QR) ✅')
                                            : (grp.is_online ? 'غائب ❌' : 'غائب (في انتظار مسح QR) ⏳')}
                                        </span>
                                      </div>
                                    </div>

                                    {grp.is_online ? (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => setAttendanceMap(prev => ({ ...prev, [std.id]: 'present' }))}
                                          className={`px-2 py-1 text-[11px] rounded-lg font-semibold transition-all ${
                                            isPresent 
                                              ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-950' 
                                              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
                                          }`}
                                        >
                                          حاضر
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setAttendanceMap(prev => ({ ...prev, [std.id]: 'absent' }))}
                                          className={`px-2 py-1 text-[11px] rounded-lg font-semibold transition-all ${
                                            !isPresent 
                                              ? 'bg-red-500 text-white shadow-sm shadow-red-950' 
                                              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
                                          }`}
                                        >
                                          غائب
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="shrink-0">
                                        {isPresent ? (
                                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-medium border border-emerald-500/20">
                                            <CheckCircle className="h-3 w-3" /> تم المسح
                                          </span>
                                        ) : (
                                          <button
                                            onClick={() => { setSelectedGroup(grp); setQrOpen(true); }}
                                            className="text-[10px] text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 px-2 py-1 rounded transition-colors"
                                            title="افتح الكاميرا لمسح باركود الطالب"
                                          >
                                            مسح QR
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Lecture Explanation Notes Textarea */}
                          <div className="bg-gray-900/90 p-4 rounded-xl border border-gray-700/60 space-y-2">
                            <label className="block text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                              <FileText className="h-4 w-4 text-indigo-400" />
                              <span>ما تم شرحه في المحاضرة (تقرير المدرس للأدمن):</span>
                            </label>
                            <textarea
                              rows={3}
                              value={lectureNotes}
                              onChange={(e) => setLectureNotes(e.target.value)}
                              placeholder="اكتب هنا ما تم شرحه في هذه المحاضرة بالتفصيل، النقاط والموضوعات المغطاة..."
                              className="w-full bg-gray-800 text-sm text-gray-100 placeholder-gray-500 rounded-lg p-3 border border-gray-700 focus:outline-none focus:border-indigo-500 transition-colors"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-3 pt-2">
                            <Button
                              onClick={handleSaveAttendance}
                              loading={savingAttendance}
                              leftIcon={<ClipboardCheck className="h-4 w-4" />}
                              className="w-full sm:w-auto"
                            >
                              حفظ كشف الغياب والتقرير
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* ── MY GROUPS (مجموعاتي الدراسية) ── */}
          <Card className="border-gray-800 bg-gray-900/40">
            <CardHeader title="جميع المجموعات الدراسية" icon={<Users className="h-5 w-5" />} />
            {groupsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : groups.length === 0 ? (
              <p className="text-gray-500 text-center py-8">لم يتم تعيينك في أي مجموعة بعد.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {groups.map((grp: any) => (
                  <button
                    key={grp.id}
                    onClick={() => { setSelectedGroup(grp); setView('group_detail'); }}
                    className="p-4 rounded-xl bg-gray-800/50 border border-gray-700/60 hover:border-indigo-500/50 hover:bg-gray-800 transition-all text-right flex flex-col justify-between group"
                  >
                    <div>
                      <Badge variant="purple" size="sm" className="mb-2">{grp.classes?.name || 'فصل'}</Badge>
                      <h3 className="font-semibold text-gray-100">{grp.name}</h3>
                      <p className="text-xs text-gray-400 mt-1">{grp.subjects?.name || 'عام'}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-gray-700/40 flex items-center justify-between text-xs text-indigo-400 w-full">
                      <span>عرض تفاصيل المجموعة وجدولها</span>
                      <ChevronRight className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* QR Scanner Modal */}
        <QrScannerModal
          open={qrOpen}
          onClose={() => setQrOpen(false)}
          groupId={selectedGroup?.id || ''}
          sessionDate={getTodayDate()}
          onScanSuccess={(scannedStudentId) => {
            setAttendanceMap((prev) => ({ ...prev, [scannedStudentId]: 'present' }));
          }}
        />
      </AppShell>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // 2. GROUP DETAIL VIEW
  // ─────────────────────────────────────────────────────────────
  return (
    <AppShell title={selectedGroup?.name || 'تفاصيل المجموعة'}>
      <div className="space-y-6 page-enter">
        {/* Back button */}
        <button
          onClick={() => { setView('dashboard'); setSelectedGroup(null); setActiveSession(null); }}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> العودة للوحة التحكم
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

        {/* Weekly Schedule Section for this group */}
        <Card>
          <CardHeader title="الجدول الأسبوعي ومواعيد الحصص" icon={<Calendar className="h-5 w-5" />} />
          {allTeacherSchedules.filter((s: any) => s.group_id === selectedGroup?.id).length === 0 ? (
            <p className="text-gray-500 text-center py-6 text-sm">لا يوجد جدول محدد لهذه المجموعة.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {allTeacherSchedules
                .filter((s: any) => s.group_id === selectedGroup?.id)
                .map((sch: any) => {
                  const status = getLectureStatus(sch);
                  const isOpen = activeSession?.scheduleId === sch.id;
                  return (
                    <div key={sch.id} className="p-4 rounded-xl border border-gray-700/60 bg-gray-800/30">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gray-700/50">
                            <Calendar className="h-4 w-4 text-gray-300" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-100">{DAY_NAMES_AR[sch.day_of_week]} ({DAY_NAMES[sch.day_of_week]})</p>
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 font-mono">
                              <Clock className="h-3 w-3" />
                              {formatTime(sch.start_time)} – {formatTime(sch.end_time)}
                              {sch.room && ` • ${sch.room}`}
                            </p>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant={isOpen ? 'secondary' : 'primary'}
                          onClick={() => handleOpenAttendance(sch, selectedGroup)}
                        >
                          {isOpen ? 'إغلاق الكشف' : 'فتح كشف الغياب والتقرير'}
                        </Button>
                      </div>

                      {isOpen && (
                        <div className="mt-4 pt-4 border-t border-gray-700/40 space-y-4">
                          <p className="text-xs text-gray-400">سجّل الحضور واكتب التقرير ثم اضغط حفظ:</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {sessionStudents.map((std: any) => {
                              const st = attendanceMap[std.id] || 'present';
                              return (
                                <div key={std.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-700/50">
                                  <div className="flex items-center gap-2">
                                    <Avatar name={std.full_name} size="sm" />
                                    <p className="text-sm text-gray-200 truncate max-w-[120px]">{std.full_name}</p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => setAttendanceMap(prev => ({ ...prev, [std.id]: 'present' }))}
                                      className={`p-1.5 rounded ${st === 'present' ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-600 hover:text-gray-400'}`}
                                      title="حاضر"
                                    ><CheckCircle className="h-4 w-4" /></button>
                                    <button
                                      onClick={() => setAttendanceMap(prev => ({ ...prev, [std.id]: 'absent' }))}
                                      className={`p-1.5 rounded ${st === 'absent' ? 'bg-red-500/20 text-red-400' : 'text-gray-600 hover:text-gray-400'}`}
                                      title="غائب"
                                    ><XCircle className="h-4 w-4" /></button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="bg-gray-900 p-3.5 rounded-xl border border-gray-700/60">
                            <label className="block text-xs font-semibold text-gray-200 mb-1.5 flex items-center gap-1.5">
                              <FileText className="h-4 w-4 text-indigo-400" />
                              <span>ما تم شرحه في المحاضرة:</span>
                            </label>
                            <textarea
                              rows={3}
                              value={lectureNotes}
                              onChange={(e) => setLectureNotes(e.target.value)}
                              placeholder="اكتب ما قمت بشرحه في هذه الحصة..."
                              className="w-full bg-gray-800 text-sm text-gray-100 placeholder-gray-500 rounded-lg p-3 border border-gray-700 focus:outline-none focus:border-indigo-500"
                            />
                          </div>

                          <Button
                            onClick={handleSaveAttendance}
                            loading={savingAttendance}
                            leftIcon={<ClipboardCheck className="h-4 w-4" />}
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


        {/* Enrolled Students List */}
        <Card>
          <div className="flex items-center justify-between">
            <CardHeader title={`الطلاب المسجلين (${sessionStudents.length})`} icon={<Users className="h-5 w-5" />} />
            {sessionStudents.length > 0 && (
              <button
                onClick={() => {
                  const anyRevealed = sessionStudents.some((s: any) => revealedPasswords[s.id]);
                  if (anyRevealed) {
                    setRevealedPasswords({});
                  } else {
                    const all: Record<string, boolean> = {};
                    sessionStudents.forEach((s: any) => { all[s.id] = true; });
                    setRevealedPasswords(all);
                  }
                }}
                className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors ml-3 shrink-0"
              >
                {sessionStudents.some((s: any) => revealedPasswords[s.id])
                  ? <><EyeOff className="h-3.5 w-3.5" /> إخفاء كل الكلمات</>
                  : <><Eye className="h-3.5 w-3.5" /> إظهار كل الكلمات</>
                }
              </button>
            )}
          </div>
          {sessionStudentsLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : sessionStudents.length === 0 ? (
            <p className="text-gray-500 text-center py-6 text-sm">لا يوجد طلاب مسجلين في هذه المجموعة.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sessionStudents.map((student: any) => {
                const isRevealed = !!revealedPasswords[student.id];
                return (
                  <div key={student.id} className="p-3.5 rounded-xl bg-gray-800/50 border border-gray-700/40 space-y-2.5">
                    {/* Name + Avatar */}
                    <div className="flex items-center gap-3">
                      <Avatar name={student.full_name} src={student.avatar_url} size="md" />
                      <p className="font-semibold text-gray-100 truncate flex-1">{student.full_name}</p>
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-2 bg-gray-900/60 rounded-lg px-2.5 py-1.5">
                      <Mail className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                      <span className="text-xs text-gray-300 font-mono flex-1 truncate" dir="ltr">
                        {student.email || '—'}
                      </span>
                      {student.email && (
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(student.email);
                            toast.success('تم نسخ الإيميل ✅');
                          }}
                          className="text-gray-500 hover:text-indigo-400 transition-colors"
                          title="نسخ الإيميل"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Password */}
                    <div className="flex items-center gap-2 bg-gray-900/60 rounded-lg px-2.5 py-1.5">
                      <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span className="text-xs font-mono flex-1 truncate" dir="ltr">
                        {student.plain_password
                          ? (isRevealed
                              ? <span className="text-amber-300">{student.plain_password}</span>
                              : <span className="text-gray-600 tracking-widest">{'•'.repeat(Math.min(student.plain_password.length, 10))}</span>
                            )
                          : <span className="text-gray-600">غير محفوظة</span>
                        }
                      </span>
                      {student.plain_password && (
                        <>
                          <button
                            onClick={() => setRevealedPasswords(prev => ({ ...prev, [student.id]: !prev[student.id] }))}
                            className="text-gray-500 hover:text-amber-400 transition-colors"
                            title={isRevealed ? 'إخفاء' : 'إظهار'}
                          >
                            {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                          {isRevealed && (
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(student.plain_password);
                                toast.success('تم نسخ كلمة المرور ✅');
                              }}
                              className="text-gray-500 hover:text-amber-400 transition-colors"
                              title="نسخ الكلمة"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

      </div>

      {/* QR Scanner */}
      <QrScannerModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        groupId={selectedGroup?.id || ''}
        sessionDate={activeSession?.date || getTodayDate()}
        sessionId={activeSession?.sessionId}
        onScanSuccess={(scannedStudentId) => {
          setAttendanceMap((prev) => ({ ...prev, [scannedStudentId]: 'present' }));
        }}
        onSessionCreated={(sessId) => {
          setActiveSession((prev: any) => prev ? ({ ...prev, sessionId: sessId }) : prev);
        }}
      />
    </AppShell>
  );
}
