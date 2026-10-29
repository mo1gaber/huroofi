import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  BookOpen, Calendar, Clock, Users, FileText, CheckCircle, 
  XCircle, Sparkles, Filter, ChevronDown, ChevronUp, UserCheck, 
  AlertTriangle, Trash2, Globe, Building2, ShieldCheck, ShieldAlert,
  MapPin, CheckCircle2
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader, StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';

function formatTimeOnly(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function diffMinutes(start: string | null, end: string | null): { text: string; minutes: number } {
  if (!start || !end) return { text: '—', minutes: 0 };
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return { text: '⚠️ غير منتظم', minutes: 0 };
  return { text: `${diff} دقيقة`, minutes: diff };
}

export default function LectureMonitoringPage() {
  const queryClient = useQueryClient();
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>(''); // '' | 'online' | 'offline' | 'suspicious'
  const [expandedStudents, setExpandedStudents] = useState<Record<string, boolean>>({});

  // Modals state
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [deletingSession, setDeletingSession] = useState<any | null>(null);
  const [isDeletingSession, setIsDeletingSession] = useState(false);

  // 1. Fetch teachers for filter
  const { data: teachers = [] } = useQuery({
    queryKey: ['admin-teachers-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'teacher')
        .order('full_name');
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // 2. Fetch groups for filter
  const { data: groups = [] } = useQuery({
    queryKey: ['admin-groups-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('id, name, is_online, is_archived')
        .order('name');
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // 3. Fetch teacher attendance (GPS check-ins) to cross-reference presence
  const { data: allTeacherAttendance = [] } = useQuery({
    queryKey: ['admin-teacher-attendance-check'],
    queryFn: async () => {
      const { data } = await supabase
        .from('teacher_attendance')
        .select('id, teacher_id, date, is_verified, check_in_at, check_out_at, check_in_distance_m');
      return (data || []) as any[];
    },
    refetchInterval: 30000,
  });

  // 4. Fetch lecture sessions with attendance records & notes
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['admin-lecture-monitoring', selectedTeacherId, selectedGroupId, selectedDate],
    queryFn: async () => {
      let query = supabase
        .from('attendance_sessions')
        .select(`
          id, session_date, opened_at, saved_at, notes, teacher_id, group_id,
          groups(id, name, is_online, session_price, classes(name), subjects(name)),
          profiles:teacher_id(id, full_name, phone, avatar_url),
          attendance_records(
            id, status, student_id,
            profiles:student_id(id, full_name, avatar_url, phone)
          )
        `)
        .not('saved_at', 'is', null)
        .order('session_date', { ascending: false })
        .order('opened_at', { ascending: false });

      if (selectedTeacherId) query = query.eq('teacher_id', selectedTeacherId);
      if (selectedGroupId) query = query.eq('group_id', selectedGroupId);
      if (selectedDate) query = query.eq('session_date', selectedDate);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).filter((s: any) => Boolean(s.saved_at)) as any[];
    },
    refetchInterval: 15000,
  });

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleDeleteSingleSession = async () => {
    if (!deletingSession) return;
    setIsDeletingSession(true);
    try {
      await supabase.from('attendance_records').delete().eq('session_id', deletingSession.id);
      const { error } = await supabase.from('attendance_sessions').delete().eq('id', deletingSession.id);
      if (error) throw error;

      toast.success('✅ تم حذف المحاضرة وسجلاتها بنجاح واستبعادها من الحساب');
      queryClient.invalidateQueries({ queryKey: ['admin-lecture-monitoring'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-qr-lectures'] });
      setDeletingSession(null);
    } catch (err: any) {
      toast.error(err.message || 'فشل حذف المحاضرة');
    } finally {
      setIsDeletingSession(false);
    }
  };

  const handleClearAllTestData = async () => {
    setIsClearing(true);
    try {
      await supabase.from('attendance_records').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('attendance_sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('teacher_attendance').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      queryClient.invalidateQueries({ queryKey: ['admin-lecture-monitoring'] });
      queryClient.invalidateQueries({ queryKey: ['monitoring-checkins'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-qr-lectures'] });
      toast.success('✅ تم مسح جميع سجلات الحضور والانصراف السابقة بنجاح!');
      setClearConfirmOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'فشل مسح السجلات، يرجى تشغيل كود SQL في Supabase');
    } finally {
      setIsClearing(false);
    }
  };

  const toggleStudentList = (id: string) => {
    setExpandedStudents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // ── Verification & Anti-Cheat Helper ─────────────────────────────────────────
  const evaluateLectureIntegrity = (sess: any) => {
    const isOnline = !!sess.groups?.is_online;
    const teacherGps = allTeacherAttendance.find(
      (a: any) => a.teacher_id === sess.teacher_id && a.date === sess.session_date
    );

    const { minutes: durationMinutes, text: durationText } = diffMinutes(sess.opened_at, sess.saved_at);
    const records = sess.attendance_records || [];
    const presentStudents = records.filter((r: any) => r.status === 'present');

    const flags: string[] = [];

    // Rule 1: In-center groups MUST have teacher GPS presence
    if (!isOnline) {
      if (!teacherGps) {
        flags.push('المعلم لم يقم بتسجيل حضور GPS بالسنتر في هذا اليوم ❌');
      } else if (!teacherGps.is_verified) {
        flags.push('تسجيل GPS للمعلم كان خارج نطاق السنتر المسموح ⚠️');
      }
    }

    // Rule 2: Minimum realistic duration (at least 15 mins)
    if (sess.opened_at && sess.saved_at && durationMinutes < 15) {
      flags.push(`مدة المحاضرة قصيرة جداً (${durationMinutes} دقيقة فقط) — اشتباه تسجيل وحفظ سريع! ⏱️`);
    }

    // Rule 3: Zero students attended
    if (records.length > 0 && presentStudents.length === 0) {
      flags.push('لم يحضر أي طالب في هذه المحاضرة (0 طلاب) ⚠️');
    }

    // Rule 4: No explanation report
    if (!sess.notes || sess.notes.trim().length < 5) {
      flags.push('لم يقم المعلم بكتابة تقرير الشرح 📝');
    }

    const isSuspicious = flags.length > 0;

    return {
      isOnline,
      teacherGps,
      durationMinutes,
      durationText,
      presentCount: presentStudents.length,
      totalCount: records.length,
      flags,
      isSuspicious,
    };
  };

  // ── Filter by Type / Suspicious ──────────────────────────────────────────────
  const filteredSessions = sessions.filter((sess: any) => {
    if (!selectedType) return true;
    const integrity = evaluateLectureIntegrity(sess);
    if (selectedType === 'online') return integrity.isOnline;
    if (selectedType === 'offline') return !integrity.isOnline;
    if (selectedType === 'suspicious') return integrity.isSuspicious;
    if (selectedType === 'verified') return !integrity.isSuspicious;
    return true;
  });

  // ── Stats calculation ────────────────────────────────────────────────────────
  const totalLecturesCount = sessions.length;
  let totalAttended = 0;
  let totalEnrolledCount = 0;
  let totalSuspiciousCount = 0;

  sessions.forEach((s: any) => {
    const recs = s.attendance_records || [];
    totalEnrolledCount += recs.length;
    totalAttended += recs.filter((r: any) => r.status === 'present').length;
    const { isSuspicious } = evaluateLectureIntegrity(s);
    if (isSuspicious) totalSuspiciousCount++;
  });

  return (
    <AppShell title="متابعة المحاضرات">
      <div className="space-y-6 page-enter">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2.5">
              <BookOpen className="h-6 w-6 text-indigo-400" />
              <span>متابعة وتدقيق المحاضرات (كشف التلاعب والغش)</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              سجل تفصيلي بكافة المحاضرات المنفذة (سنتر وأونلاين) مع نظام تدقيق ذكي لمطابقة تواجد المعلم بالـ GPS والمدة الزمنية.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => setClearConfirmOpen(true)}
            >
              مسح جميع سجلات التجربة
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="إجمالي المحاضرات"
            value={totalLecturesCount}
            icon={<BookOpen className="h-6 w-6" />}
            color="indigo"
          />
          <StatCard
            label="محاضرات مستوفية ونظامية"
            value={totalLecturesCount - totalSuspiciousCount}
            icon={<ShieldCheck className="h-6 w-6" />}
            color="emerald"
          />
          <StatCard
            label="محاضرات عليها ملاحظات"
            value={totalSuspiciousCount}
            icon={<ShieldAlert className="h-6 w-6" />}
            color="orange"
          />
          <StatCard
            label="إجمالي حضور الطلاب"
            value={totalAttended}
            icon={<UserCheck className="h-6 w-6" />}
            color="violet"
          />
        </div>

        {/* Filters Bar */}
        <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Select
              label="تصفية حسب المعلم"
              options={[
                { value: '', label: 'جميع المعلمين' },
                ...teachers.map((t: any) => ({ value: t.id, label: t.full_name }))
              ]}
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
            />
          </div>

          <div>
            <Select
              label="تصفية حسب المجموعة"
              options={[
                { value: '', label: 'جميع المجموعات' },
                ...groups.map((g: any) => ({ 
                  value: g.id, 
                  label: `${g.name} ${g.is_online ? '(أونلاين 🌐)' : '(سنتر 🏫)'}${g.is_archived ? ' [مؤرشفة 📁]' : ''}` 
                }))
              ]}
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">تصفية حسب نوع المحاضرة والتدقيق</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
            >
              <option value="">جميع المحاضرات</option>
              <option value="offline">محاضرات السنتر (حضوري) 🏫</option>
              <option value="online">محاضرات أونلاين (عن بعد) 🌐</option>
              <option value="suspicious">⚠️ محاضرات بها اشتباه / ملاحظات فقط</option>
              <option value="verified">✅ محاضرات موثقة ونظامية فقط</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">تصفية حسب التاريخ</label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none"
              />
              {(selectedTeacherId || selectedGroupId || selectedDate || selectedType) && (
                <button
                  onClick={() => {
                    setSelectedTeacherId('');
                    setSelectedGroupId('');
                    setSelectedDate('');
                    setSelectedType('');
                  }}
                  className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline shrink-0"
                >
                  إعادة ضبط
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Feed of Lectures */}
        {isLoading ? (
          <TableSkeleton rows={4} cols={3} />
        ) : filteredSessions.length === 0 ? (
          <Card className="text-center py-16 text-gray-500">
            <BookOpen className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لا توجد محاضرات مطابقة للبحث</p>
            <p className="text-xs text-gray-500 mt-1">تأكد من الفلاتر المختارة أو التاريخ.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredSessions.map((sess: any) => {
              const teacher = sess.profiles;
              const grp = sess.groups;
              const records = sess.attendance_records || [];
              const presentStudents = records.filter((r: any) => r.status === 'present');
              const absentStudents = records.filter((r: any) => r.status === 'absent');
              const isExpanded = !!expandedStudents[sess.id];

              const integrity = evaluateLectureIntegrity(sess);

              return (
                <Card 
                  key={sess.id} 
                  className={`transition-all space-y-4 border ${
                    integrity.isSuspicious 
                      ? 'border-amber-500/40 bg-gray-900/90 shadow-lg shadow-amber-950/20' 
                      : 'border-gray-800 hover:border-gray-700/80 bg-gray-900/70'
                  }`}
                >
                  {/* Top Bar: Lecture Name + Group Type + Date + Delete */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-gray-800 gap-3">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className={`p-2.5 rounded-xl shrink-0 ${
                        integrity.isOnline 
                          ? 'bg-cyan-500/10 text-cyan-400' 
                          : 'bg-indigo-500/10 text-indigo-400'
                      }`}>
                        {integrity.isOnline ? <Globe className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-100 text-base">
                            {grp?.name || 'محاضرة'}
                          </h3>
                          {integrity.isOnline ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                              <Globe className="h-3 w-3" /> أونلاين
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                              <Building2 className="h-3 w-3" /> سنتر
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full font-mono">
                            💰 {grp?.session_price || 100} ج
                          </span>

                          {grp?.subjects?.name && (
                            <span className="text-xs bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded font-medium">
                              {grp.subjects.name}
                            </span>
                          )}
                          {grp?.classes?.name && (
                            <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded">
                              {grp.classes.name}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-2">
                          <span className="text-gray-300 font-semibold">المعلم/المعلمة:</span>
                          <span className="text-indigo-300 font-medium">{teacher?.full_name || 'غير محدد'}</span>
                          {teacher?.phone && (
                            <span className="text-gray-500 font-mono text-[11px]" dir="ltr">
                              ({teacher.phone})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Timing & Actions */}
                    <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
                      <span className="bg-gray-800 text-gray-300 px-2.5 py-1 rounded-lg border border-gray-700 flex items-center gap-1 text-xs font-mono">
                        <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                        <span>{formatDate(sess.session_date)} ({sess.session_date})</span>
                      </span>

                      {/* Delete lecture button */}
                      <button
                        onClick={() => setDeletingSession(sess)}
                        className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 bg-red-950/30 hover:bg-red-900/40 border border-red-500/30 px-2.5 py-1.5 rounded-lg transition-colors"
                        title="حذف هذه المحاضرة نهائياً واستبعادها من الحساب"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف المحاضرة</span>
                      </button>
                    </div>
                  </div>

                  {/* 🛡️ ANTI-CHEAT & INTEGRITY VERIFICATION CARD */}
                  <div className={`p-3.5 rounded-xl border ${
                    integrity.isSuspicious 
                      ? 'bg-amber-950/20 border-amber-500/40' 
                      : 'bg-emerald-950/20 border-emerald-500/30'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {integrity.isSuspicious ? (
                          <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0" />
                        ) : (
                          <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                        )}
                        <div>
                          <p className="text-xs font-bold text-gray-100 flex items-center gap-2">
                            <span>حالة توثيق المحاضرة:</span>
                            {integrity.isSuspicious ? (
                              <span className="text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded text-[11px] font-semibold">
                                ⚠️ اشتباه مخالفة ({integrity.flags.length} ملاحظات)
                              </span>
                            ) : (
                              <span className="text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded text-[11px] font-semibold">
                                ✅ موثقة ونظامية (مستوفية للشروط)
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-3 text-xs text-gray-400 mt-1 flex-wrap font-mono">
                            {/* GPS Status */}
                            {integrity.isOnline ? (
                              <span className="text-cyan-400 flex items-center gap-1">
                                <Globe className="h-3.5 w-3.5" /> أونلاين (غير مقيد بـ GPS السنتر)
                              </span>
                            ) : integrity.teacherGps?.is_verified ? (
                              <span className="text-emerald-400 flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" /> GPS موثّق بالسنتر (دخول: {formatTimeOnly(integrity.teacherGps.check_in_at)})
                              </span>
                            ) : (
                              <span className="text-red-400 font-bold flex items-center gap-1">
                                <AlertTriangle className="h-3.5 w-3.5" /> المعلم لم يسجل حضور بالسنتر اليوم!
                              </span>
                            )}

                            {/* Duration */}
                            <span className="flex items-center gap-1 text-gray-300">
                              <Clock className="h-3.5 w-3.5 text-indigo-400" />
                              <span>المدة: </span>
                              <b className={integrity.durationMinutes < 15 ? 'text-red-400' : 'text-emerald-400'}>
                                {integrity.durationText}
                              </b>
                              <span className="text-[11px] text-gray-500">
                                (فتح: {formatTimeOnly(sess.opened_at)} → حفظ: {formatTimeOnly(sess.saved_at)})
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right indicator: Attendance count */}
                      <div className="text-left sm:text-right shrink-0 bg-gray-900/80 px-3 py-1.5 rounded-lg border border-gray-800">
                        <span className="text-xs text-gray-400 block">الحضور:</span>
                        <span className="font-mono font-bold text-sm text-emerald-400">
                          {presentStudents.length} <span className="text-xs text-gray-400 font-normal">من أصل {records.length}</span>
                        </span>
                      </div>
                    </div>

                    {/* Fraud / Suspicious reasons list if any */}
                    {integrity.flags.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-amber-500/30 space-y-1">
                        <p className="text-[11px] font-bold text-amber-300">أسباب الملاحظات والاشتباه:</p>
                        <ul className="text-xs text-amber-200/90 list-disc list-inside space-y-0.5">
                          {integrity.flags.map((flag, idx) => (
                            <li key={idx}>{flag}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Attendance Summary Bar */}
                  <div className="bg-gray-900/60 p-3.5 rounded-xl border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-200">
                          {integrity.isOnline 
                            ? 'حضور الطلاب (تسجيل يدوي أونلاين):' 
                            : 'حضور الطلاب بناءً على مسح الـ QR كود:'
                          }
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5 font-mono">
                          حضر <b className="text-emerald-400 font-bold">{presentStudents.length}</b> من أصل <b className="text-gray-300">{records.length}</b> طالب
                          {absentStudents.length > 0 && (
                            <span className="text-red-400 font-semibold mr-2">
                              • غائب: {absentStudents.length}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {records.length > 0 && (
                      <button
                        onClick={() => toggleStudentList(sess.id)}
                        className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold self-start sm:self-center"
                      >
                        <span>{isExpanded ? 'إخفاء تفاصيل الطلاب' : 'عرض كشف أسماء الطلاب'}</span>
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Expanded Student Attendance Roster */}
                  {isExpanded && (
                    <div className="p-3 bg-gray-950/80 rounded-xl border border-gray-800/80 space-y-3 animate-in fade-in duration-150">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle className="h-3.5 w-3.5" />
                          <span>الطلاب الحاضرين ({presentStudents.length}):</span>
                        </p>
                        {presentStudents.length === 0 ? (
                          <p className="text-xs text-gray-500 italic pr-4">لم يحضر أي طالب في هذه المحاضرة.</p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {presentStudents.map((r: any) => (
                              <div key={r.id} className="flex items-center gap-2 p-2 rounded-lg bg-emerald-950/20 border border-emerald-500/20">
                                <Avatar name={r.profiles?.full_name || 'طالب'} src={r.profiles?.avatar_url} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-gray-200 truncate">{r.profiles?.full_name || 'طالب'}</p>
                                  <span className="text-[10px] text-emerald-400 font-mono">
                                    {integrity.isOnline ? 'حاضر (أونلاين) ✅' : 'حاضر بالـ QR ✅'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {absentStudents.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-gray-800">
                          <p className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>الطلاب الغائبين ({absentStudents.length}):</span>
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {absentStudents.map((r: any) => (
                              <div key={r.id} className="flex items-center gap-2 p-2 rounded-lg bg-gray-900 border border-gray-800">
                                <Avatar name={r.profiles?.full_name || 'طالب'} src={r.profiles?.avatar_url} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-gray-400 truncate">{r.profiles?.full_name || 'طالب'}</p>
                                  <span className="text-[10px] text-red-400 font-mono">غائب ❌</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* What was explained in the Lecture (Notes) */}
                  <div className="bg-gray-950/90 rounded-xl p-3.5 border border-gray-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-indigo-400" />
                        <span>ما تم شرحه في المحاضرة (تقرير المعلم):</span>
                      </span>
                      {!sess.notes && (
                        <span className="text-[11px] text-amber-400 font-medium flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded">
                          <AlertTriangle className="h-3 w-3" /> لم يُكتب تقرير
                        </span>
                      )}
                    </div>

                    {sess.notes ? (
                      <p className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed font-sans bg-gray-900/60 p-3 rounded-lg border border-gray-800/80">
                        {sess.notes}
                      </p>
                    ) : (
                      <p className="text-xs text-gray-500 italic p-2">
                        لم يقم المعلم بكتابة تقرير الشرح لهذه المحاضرة عند حفظ الكشف.
                      </p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Modal: Confirm Delete Single Lecture */}
        <ConfirmModal
          open={!!deletingSession}
          onClose={() => setDeletingSession(null)}
          onConfirm={handleDeleteSingleSession}
          title="حذف المحاضرة وسجلاتها"
          message={`هل أنت متأكد من حذف محاضرة "${deletingSession?.groups?.name || 'محاضرة'}" المنعقدة بتاريخ ${deletingSession?.session_date} للمعلم "${deletingSession?.profiles?.full_name}"؟ سيتم حذف جميع سجلات الحضور الخاصة بها واستبعادها من الحساب.`}
          confirmLabel="نعم، حذف المحاضرة نهائياً"
          confirmVariant="danger"
          loading={isDeletingSession}
        />

        {/* Confirmation Modal to Clear All Test Attendance Data */}
        <ConfirmModal
          open={clearConfirmOpen}
          onClose={() => setClearConfirmOpen(false)}
          onConfirm={handleClearAllTestData}
          title="مسح جميع سجلات الحضور والانصراف (التجربة)"
          message="هل أنت متأكد من مسح جميع سجلات حضور وغياب الطلاب والمدرسين السابقة؟ سيتم تصفير جميع بيانات التجربة للبدء من جديد."
          confirmLabel="نعم، مسح جميع السجلات"
          confirmVariant="danger"
          loading={isClearing}
        />
      </div>
    </AppShell>
  );
}
