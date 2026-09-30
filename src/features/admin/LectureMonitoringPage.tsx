import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  BookOpen, Calendar, Clock, Users, FileText, CheckCircle, 
  XCircle, Sparkles, Filter, ChevronDown, ChevronUp, UserCheck, AlertTriangle, Trash2 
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

function diffMinutes(start: string | null, end: string | null): string {
  if (!start || !end) return '—';
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return '⚠️ غير منتظم';
  return `${diff} دقيقة`;
}

export default function LectureMonitoringPage() {
  const queryClient = useQueryClient();
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [expandedStudents, setExpandedStudents] = useState<Record<string, boolean>>({});
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const handleClearAllTestData = async () => {
    setIsClearing(true);
    try {
      await supabase.from('attendance_records').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('attendance_sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('teacher_attendance').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      queryClient.invalidateQueries({ queryKey: ['admin-lecture-monitoring'] });
      queryClient.invalidateQueries({ queryKey: ['monitoring-checkins'] });
      toast.success('✅ تم مسح جميع سجلات الحضور والانصراف السابقة بنجاح!');
      setClearConfirmOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'فشل مسح السجلات، يرجى تشغيل كود SQL في Supabase');
    } finally {
      setIsClearing(false);
    }
  };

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
        .select('id, name')
        .order('name');
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // 3. Fetch lecture sessions with attendance records & notes
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['admin-lecture-monitoring', selectedTeacherId, selectedGroupId, selectedDate],
    queryFn: async () => {
      let query = supabase
        .from('attendance_sessions')
        .select(`
          id, session_date, opened_at, saved_at, notes, teacher_id, group_id,
          groups(id, name, classes(name), subjects(name)),
          profiles:teacher_id(id, full_name, phone, avatar_url),
          attendance_records(
            id, status, student_id,
            profiles:student_id(id, full_name, avatar_url, phone)
          )
        `)
        .order('session_date', { ascending: false })
        .order('opened_at', { ascending: false });

      if (selectedTeacherId) query = query.eq('teacher_id', selectedTeacherId);
      if (selectedGroupId) query = query.eq('group_id', selectedGroupId);
      if (selectedDate) query = query.eq('session_date', selectedDate);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as any[];
    },
    refetchInterval: 15000,
  });

  const toggleStudentList = (id: string) => {
    setExpandedStudents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Stats calculation
  const totalLecturesCount = sessions.length;
  const totalNotesCount = sessions.filter((s: any) => !!s.notes).length;
  let totalAttendedViaQr = 0;
  let totalEnrolledCount = 0;

  sessions.forEach((s: any) => {
    const recs = s.attendance_records || [];
    totalEnrolledCount += recs.length;
    totalAttendedViaQr += recs.filter((r: any) => r.status === 'present').length;
  });

  const attendancePercent = totalEnrolledCount > 0 
    ? Math.round((totalAttendedViaQr / totalEnrolledCount) * 100) 
    : 0;

  return (
    <AppShell title="متابعة المحاضرات">
      <div className="space-y-6 page-enter">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2.5">
              <BookOpen className="h-6 w-6 text-indigo-400" />
              <span>متابعة المحاضرات (حضور QR وتقارير الشرح)</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              سجل تفصيلي بجميع المحاضرات المنفذة، مواعيدها، الطلاب الذين حضروا عبر مسح الـ QR، واسم المعلم وما تم شرحه.
            </p>
          </div>

          <Button
            variant="danger"
            size="sm"
            leftIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => setClearConfirmOpen(true)}
          >
            مسح جميع سجلات التجربة
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="إجمالي المحاضرات المنفذة"
            value={totalLecturesCount}
            icon={<BookOpen className="h-6 w-6" />}
            color="indigo"
          />
          <StatCard
            label="تقارير الشرح المستلمة"
            value={totalNotesCount}
            icon={<FileText className="h-6 w-6" />}
            color="violet"
          />
          <StatCard
            label="الطلاب الحاضرين بالـ QR"
            value={totalAttendedViaQr}
            icon={<Sparkles className="h-6 w-6" />}
            color="emerald"
          />
          <StatCard
            label="متوسط نسبة الحضور"
            value={`${attendancePercent}%`}
            icon={<UserCheck className="h-6 w-6" />}
            color="orange"
          />
        </div>

        {/* Filters Bar */}
        <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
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
                ...groups.map((g: any) => ({ value: g.id, label: g.name }))
              ]}
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">تصفية حسب التاريخ</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none"
            />
          </div>

          <div className="flex items-end pb-1">
            {(selectedTeacherId || selectedGroupId || selectedDate) && (
              <button
                onClick={() => {
                  setSelectedTeacherId('');
                  setSelectedGroupId('');
                  setSelectedDate('');
                }}
                className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline"
              >
                إعادة ضبط جميع الفلاتر
              </button>
            )}
          </div>
        </div>

        {/* Main Feed of Lectures */}
        {isLoading ? (
          <TableSkeleton rows={4} cols={3} />
        ) : sessions.length === 0 ? (
          <Card className="text-center py-16 text-gray-500">
            <BookOpen className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لا توجد محاضرات مطابقة للبحث</p>
            <p className="text-xs text-gray-500 mt-1">تأكد من اختيار تاريخ أو معلم لديه محاضرات مسجلة.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {sessions.map((sess: any) => {
              const teacher = sess.profiles;
              const grp = sess.groups;
              const records = sess.attendance_records || [];
              const presentStudents = records.filter((r: any) => r.status === 'present');
              const absentStudents = records.filter((r: any) => r.status === 'absent');
              const isExpanded = !!expandedStudents[sess.id];
              const duration = diffMinutes(sess.opened_at, sess.saved_at);

              return (
                <Card key={sess.id} className="border-gray-800 hover:border-gray-700/80 transition-all space-y-4">
                  {/* Top Bar: Lecture Name + Teacher + Date */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-gray-800 gap-3">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-gray-100 text-base">
                            {grp?.name || 'محاضرة'}
                          </h3>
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

                    {/* Timing & Date Badges */}
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="bg-gray-800 text-gray-300 px-2.5 py-1 rounded-lg border border-gray-700 flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                        <span>{formatDate(sess.session_date)} ({sess.session_date})</span>
                      </span>
                      <span className="bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        <span>فتح: {formatTimeOnly(sess.opened_at)}</span>
                      </span>
                      <span className="bg-indigo-950/40 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-lg">
                        حفظ: {formatTimeOnly(sess.saved_at)} ({duration})
                      </span>
                    </div>
                  </div>

                  {/* Attendance by QR Summary */}
                  <div className="bg-gray-900/60 p-3.5 rounded-xl border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-200">
                          حضور الطلاب بناءً على مسح الـ QR كود:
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
                          <span>الطلاب الحاضرين (مسح الـ QR كود) ({presentStudents.length}):</span>
                        </p>
                        {presentStudents.length === 0 ? (
                          <p className="text-xs text-gray-500 italic pr-4">لم يتم مسح QR لأي طالب في هذه المحاضرة.</p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {presentStudents.map((r: any) => (
                              <div key={r.id} className="flex items-center gap-2 p-2 rounded-lg bg-emerald-950/20 border border-emerald-500/20">
                                <Avatar name={r.profiles?.full_name || 'طالب'} src={r.profiles?.avatar_url} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-gray-200 truncate">{r.profiles?.full_name || 'طالب'}</p>
                                  <span className="text-[10px] text-emerald-400 font-mono">حاضر بالـ QR ✅</span>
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
                                  <span className="text-[10px] text-red-400 font-mono">لم يمسح QR ❌</span>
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
