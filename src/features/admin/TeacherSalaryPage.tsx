import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users, Calendar, DollarSign, BookOpen, Plus, Trash2,
  ChevronDown, ChevronUp, Calculator, Banknote, X, Save,
  TrendingUp, Award, FileDown
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader, StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import TeacherReportModal from '../../components/pdf/TeacherReportModal';
import toast from 'react-hot-toast';

const PRICE_PER_LECTURE = 100; // EGP

// ─── Add Lecture Modal ────────────────────────────────────────────────────────
function AddLectureModal({
  teacher,
  onClose,
  onAdded,
}: {
  teacher: any;
  onClose: () => void;
  onAdded: () => void;
}) {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [name, setName] = useState('محاضرة');
  const [notes, setNotes] = useState('');
  const [price, setPrice] = useState(PRICE_PER_LECTURE);
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) { toast.error('اكتب اسم المحاضرة'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('teacher_lecture_log').insert({
        teacher_id: teacher.id,
        lecture_date: date,
        lecture_name: name.trim(),
        notes: notes.trim() || null,
        price_per_lecture: price,
        source: 'manual',
      });
      if (error) throw error;
      toast.success('✅ تمت إضافة المحاضرة');
      onAdded();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'فشل الإضافة');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-100 flex items-center gap-2">
            <Plus className="h-4 w-4 text-emerald-400" />
            إضافة محاضرة يدوياً
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 bg-gray-800 rounded-xl p-3">
          <Avatar name={teacher.full_name} src={teacher.avatar_url} size="sm" />
          <span className="font-semibold text-gray-200">{teacher.full_name}</span>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">📅 تاريخ المحاضرة</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">📚 اسم / وصف المحاضرة</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: محاضرة قواعد اللغة — المستوى 3"
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">💰 سعر المحاضرة (جنيه)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              min={0}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">📝 ملاحظات (اختياري)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="أي ملاحظات إضافية..."
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button onClick={handleAdd} loading={saving} leftIcon={<Save className="h-4 w-4" />} className="flex-1">
            إضافة المحاضرة
          </Button>
          <Button variant="secondary" onClick={onClose} className="flex-1">إلغاء</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TeacherSalaryPage() {
  const queryClient = useQueryClient();

  // Current month as default filter
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [addLectureTeacher, setAddLectureTeacher] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSessionTarget, setDeleteSessionTarget] = useState<any | null>(null);
  const [isDeletingSession, setIsDeletingSession] = useState(false);
  const [pdfTeacher, setPdfTeacher] = useState<any | null>(null);
  const [pdfMode, setPdfMode] = useState<'combined' | 'gps' | 'salary'>('salary');

  // Month range
  const [yearStr, monthStr] = selectedMonth.split('-');
  const monthStart = `${yearStr}-${monthStr}-01`;
  const lastDay = new Date(Number(yearStr), Number(monthStr), 0).getDate();
  const monthEnd = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

  // ── Queries ─────────────────────────────────────────────────────────────────
  const { data: teachers = [] } = useQuery({
    queryKey: ['admin-teachers-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, avatar_url')
        .eq('role', 'teacher')
        .order('full_name');
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // Manual lectures from teacher_lecture_log
  const { data: manualLectures = [], isLoading: manualLoading, refetch: refetchManual } = useQuery({
    queryKey: ['teacher-lecture-log', selectedMonth],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teacher_lecture_log')
        .select('*, profiles(full_name, avatar_url)')
        .gte('lecture_date', monthStart)
        .lte('lecture_date', monthEnd)
        .order('lecture_date', { ascending: false });
      if (error) {
        // Table might not exist yet
        if (error.message.includes('relation') || error.code === '42P01') return [];
        throw error;
      }
      return (data || []) as any[];
    },
  });

  // QR & Online lectures from attendance_sessions
  const { data: qrLectures = [], isLoading: qrLoading } = useQuery({
    queryKey: ['teacher-qr-lectures', selectedMonth],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_sessions')
        .select('id, group_id, teacher_id, session_date, saved_at, notes, groups(id, name, is_online, session_price, subjects(name))')
        .not('saved_at', 'is', null)
        .gte('session_date', monthStart)
        .lte('session_date', monthEnd)
        .order('session_date', { ascending: false });
      if (error) throw error;
      return (data || []).filter((l: any) => Boolean(l.saved_at)) as any[];
    },
  });

  const isLoading = manualLoading || qrLoading;

  // ── Build teacher summaries ──────────────────────────────────────────────────
  const teacherSummaries = teachers.map((t: any) => {
    const manual = manualLectures.filter((l: any) => l.teacher_id === t.id);
    const rawQr = qrLectures.filter((l: any) => l.teacher_id === t.id && Boolean(l.saved_at));

    // Deduplicate QR sessions by (group_id, session_date) so duplicate saves never overcount
    const seenQr = new Set<string>();
    const qr = rawQr.filter((l: any) => {
      const gid = l.group_id || l.groups?.id || 'group';
      const key = `${gid}_${l.session_date}`;
      if (seenQr.has(key)) return false;
      seenQr.add(key);
      return true;
    });

    const manualTotal = manual.reduce((sum: number, l: any) => sum + (l.price_per_lecture || PRICE_PER_LECTURE), 0);
    const qrTotal = qr.reduce((sum: number, l: any) => sum + (Number(l.groups?.session_price) || PRICE_PER_LECTURE), 0);
    const totalLectures = manual.length + qr.length;
    const totalSalary = manualTotal + qrTotal;

    return { teacher: t, manual, qr, totalLectures, totalSalary, manualTotal, qrTotal };
  }).filter((s) => s.totalLectures > 0 || expandedTeacherId === s.teacher.id);

  // ── Stats ────────────────────────────────────────────────────────────────────
  const grandTotalLectures = teacherSummaries.reduce((s, t) => s + t.totalLectures, 0);
  const grandTotalSalary = teacherSummaries.reduce((s, t) => s + t.totalSalary, 0);
  const activeTeachers = teacherSummaries.filter((t) => t.totalLectures > 0).length;

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleDeleteManual = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase.from('teacher_lecture_log').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success('✅ تم حذف المحاضرة');
      queryClient.invalidateQueries({ queryKey: ['teacher-lecture-log'] });
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || 'فشل الحذف');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteSession = async () => {
    if (!deleteSessionTarget) return;
    setIsDeletingSession(true);
    try {
      await supabase.from('attendance_records').delete().eq('session_id', deleteSessionTarget.id);
      const { error } = await supabase.from('attendance_sessions').delete().eq('id', deleteSessionTarget.id);
      if (error) throw error;
      toast.success('✅ تم حذف المحاضرة واستبعادها من الراتب');
      queryClient.invalidateQueries({ queryKey: ['teacher-qr-lectures'] });
      queryClient.invalidateQueries({ queryKey: ['admin-lecture-monitoring'] });
      setDeleteSessionTarget(null);
    } catch (err: any) {
      toast.error(err.message || 'فشل حذف المحاضرة');
    } finally {
      setIsDeletingSession(false);
    }
  };

  const MONTH_NAMES_AR: Record<string, string> = {
    '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل',
    '05': 'مايو', '06': 'يونيو', '07': 'يوليو', '08': 'أغسطس',
    '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر',
  };
  const monthLabel = `${MONTH_NAMES_AR[monthStr] || monthStr} ${yearStr}`;

  // ── All teachers (including those with 0 lectures) for "add lecture" ──────────
  const allTeachersForAdd = teachers;

  return (
    <AppShell title="رواتب ومحاضرات المدرسين">
      <div className="space-y-6 page-enter">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2.5">
              <Calculator className="h-6 w-6 text-amber-400" />
              حساب رواتب ومحاضرات المدرسين
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              احسب عدد المحاضرات لكل مدرس وراتبه الشهري وفقاً لسعر الحصة المحدد لكل مجموعة.
            </p>
          </div>

          {/* Actions & Month picker */}
          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<FileDown className="h-4 w-4" />}
              onClick={() => {
                setPdfTeacher(teachers[0] || null);
                setPdfMode('salary');
              }}
              className="bg-amber-600 hover:bg-amber-500 shadow-md shadow-amber-600/30 text-white font-semibold"
            >
              تحميل تقرير PDF
            </Button>
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-400 shrink-0">الشهر:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="إجمالي المحاضرات"
            value={grandTotalLectures}
            icon={<BookOpen className="h-6 w-6" />}
            color="indigo"
          />
          <StatCard
            label="إجمالي الرواتب"
            value={`${grandTotalSalary.toLocaleString('ar-EG')} ج`}
            icon={<Banknote className="h-6 w-6" />}
            color="emerald"
          />
          <StatCard
            label="مدرسين نشطين"
            value={activeTeachers}
            icon={<Users className="h-6 w-6" />}
            color="violet"
          />
          <StatCard
            label="تسعير الحصص"
            value="حسب المجموعة"
            icon={<TrendingUp className="h-6 w-6" />}
            color="orange"
          />
        </div>

        {/* Month Summary Banner */}
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-4 flex items-center gap-4">
          <Award className="h-8 w-8 text-amber-400 shrink-0" />
          <div>
            <p className="text-amber-300 font-bold text-lg">{monthLabel}</p>
            <p className="text-sm text-gray-300">
              إجمالي الرواتب المستحقة: <span className="text-amber-400 font-bold text-xl">{grandTotalSalary.toLocaleString('ar-EG')} جنيه</span>
              {' — '}{grandTotalLectures} محاضرة لـ {activeTeachers} مدرس
            </p>
          </div>
        </div>

        {/* Add lecture for teacher with zero lectures */}
        <Card>
          <CardHeader title="إضافة محاضرة يدوياً لأي مدرس" icon={<Plus className="h-5 w-5" />} />
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {allTeachersForAdd.map((t: any) => (
              <button
                key={t.id}
                onClick={() => setAddLectureTeacher(t)}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-900 border border-gray-800 hover:border-emerald-500/50 hover:bg-gray-800/70 transition-all text-right group"
              >
                <Avatar name={t.full_name} src={t.avatar_url} size="xs" />
                <span className="text-xs font-medium text-gray-300 truncate group-hover:text-white flex-1">{t.full_name}</span>
                <Plus className="h-3.5 w-3.5 text-gray-600 group-hover:text-emerald-400 shrink-0" />
              </button>
            ))}
          </div>
        </Card>

        {/* Teachers List */}
        {isLoading ? (
          <TableSkeleton rows={4} cols={3} />
        ) : teacherSummaries.length === 0 ? (
          <Card className="text-center py-16">
            <BookOpen className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لا توجد محاضرات في {monthLabel}</p>
            <p className="text-xs text-gray-500 mt-1">أضف محاضرات يدوياً أو سيظهر هنا ما سجّله المدرسون عبر QR.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {teacherSummaries.map(({ teacher, manual, qr, totalLectures, totalSalary, qrTotal }) => {
              const isExpanded = expandedTeacherId === teacher.id;
              return (
                <Card key={teacher.id} className="border-gray-800">
                  {/* Teacher Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={teacher.full_name} src={teacher.avatar_url} size="lg" />
                      <div>
                        <h3 className="font-bold text-gray-100 text-lg">{teacher.full_name}</h3>
                        {teacher.phone && (
                          <p className="text-xs text-gray-500 font-mono" dir="ltr">{teacher.phone}</p>
                        )}
                      </div>
                    </div>

                    {/* Salary Summary */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="text-center bg-gray-900 rounded-xl px-4 py-2 border border-gray-800">
                        <p className="text-2xl font-bold text-indigo-300">{totalLectures}</p>
                        <p className="text-xs text-gray-400">محاضرة</p>
                      </div>
                      <div className="text-center bg-emerald-950/40 rounded-xl px-4 py-2 border border-emerald-500/20">
                        <p className="text-2xl font-bold text-emerald-300">{totalSalary.toLocaleString('ar-EG')}</p>
                        <p className="text-xs text-gray-400">جنيه</p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Button
                          size="sm"
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                          onClick={() => setAddLectureTeacher(teacher)}
                        >
                          إضافة محاضرة
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<FileDown className="h-3.5 w-3.5 text-amber-400" />}
                          onClick={() => {
                            setPdfTeacher(teacher);
                            setPdfMode('salary');
                          }}
                          className="border-amber-500/30 text-amber-300 hover:bg-amber-950/40 text-xs"
                        >
                          تقرير PDF
                        </Button>
                        <button
                          onClick={() => setExpandedTeacherId(isExpanded ? null : teacher.id)}
                          className="flex items-center justify-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors"
                        >
                          {isExpanded ? <><ChevronUp className="h-3.5 w-3.5" /> إخفاء التفاصيل</> : <><ChevronDown className="h-3.5 w-3.5" /> عرض التفاصيل</>}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Lecture Breakdown (expanded) */}
                  {isExpanded && (
                    <div className="mt-5 pt-4 border-t border-gray-800 space-y-4">

                      {/* Calculation box */}
                      <div className="bg-gray-900/80 rounded-xl p-4 border border-gray-800">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                            <Calculator className="h-4 w-4 text-amber-400" />
                            الحساب التفصيلي
                          </h4>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setPdfTeacher(teacher);
                                setPdfMode('salary');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-300 hover:bg-amber-900/50 text-xs font-semibold flex items-center gap-1 transition-colors"
                              title="تصدير كشف حساب الراتب بصور عالية الجودة"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              تحميل كشف الراتب (PDF)
                            </button>
                            <button
                              onClick={() => {
                                setPdfTeacher(teacher);
                                setPdfMode('combined');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-900/50 text-xs font-semibold flex items-center gap-1 transition-colors"
                              title="تصدير تقرير شامل للحضور GPS والراتب معاً في PDF واحد"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              التقرير الشامل (حضور + راتب)
                            </button>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          {qr.length > 0 && (
                            <div className="flex items-center justify-between text-gray-300">
                              <span>محاضرات المجموعات ({qr.length} محاضرة)</span>
                              <span className="font-mono font-bold text-indigo-300">{qrTotal.toLocaleString('ar-EG')} ج</span>
                            </div>
                          )}
                          {manual.length > 0 && (
                            <div className="flex items-center justify-between text-gray-300">
                              <span>محاضرات يدوية ({manual.length})</span>
                              <span className="font-mono font-bold text-emerald-300">{manual.reduce((s: number, l: any) => s + (l.price_per_lecture || PRICE_PER_LECTURE), 0).toLocaleString('ar-EG')} ج</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between border-t border-gray-700 pt-2 font-bold text-gray-100">
                            <span>📊 الإجمالي</span>
                            <span className="text-xl font-mono text-amber-400">{totalSalary.toLocaleString('ar-EG')} جنيه</span>
                          </div>
                        </div>
                      </div>

                      {/* QR Lectures List */}
                      {qr.length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2 flex items-center gap-1.5">
                            <Badge variant="purple" size="sm">QR</Badge> محاضرات مسجلة تلقائياً ({qr.length})
                          </h4>
                          <div className="space-y-1.5">
                            {qr.map((lec: any) => (
                              <div key={lec.id} className="flex items-center justify-between bg-gray-900/60 rounded-lg px-3 py-2 border border-gray-800 text-xs group">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-indigo-400">{lec.session_date}</span>
                                  <span className="text-gray-300 font-medium">{lec.groups?.name || '—'}</span>
                                  {lec.groups?.is_online ? (
                                    <span className="text-[10px] text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.5 rounded font-medium">
                                      أونلاين 🌐
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded font-medium">
                                      سنتر 🏫
                                    </span>
                                  )}
                                  {lec.groups?.subjects?.name && (
                                    <Badge variant="default" size="sm">{lec.groups.subjects.name}</Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono text-indigo-300 font-bold">{(lec.groups?.session_price || PRICE_PER_LECTURE)} ج</span>
                                  <button
                                    onClick={() => setDeleteSessionTarget(lec)}
                                    className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-all p-1"
                                    title="حذف هذه المحاضرة واستبعادها من الراتب"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Manual Lectures List */}
                      {manual.length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold text-gray-400 uppercase mb-2 flex items-center gap-1.5">
                            <Badge variant="success" size="sm">يدوي</Badge> محاضرات مضافة يدوياً ({manual.length})
                          </h4>
                          <div className="space-y-1.5">
                            {manual.map((lec: any) => (
                              <div key={lec.id} className="flex items-center justify-between bg-gray-900/60 rounded-lg px-3 py-2 border border-gray-800 text-xs group">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-emerald-400 shrink-0">{lec.lecture_date}</span>
                                  <span className="text-gray-300 truncate">{lec.lecture_name}</span>
                                  {lec.notes && (
                                    <span className="text-gray-500 truncate hidden sm:block">— {lec.notes}</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono text-emerald-300 font-bold">{(lec.price_per_lecture || PRICE_PER_LECTURE)} ج</span>
                                  <button
                                    onClick={() => setDeleteTarget(lec)}
                                    className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-all p-1"
                                    title="حذف المحاضرة"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {qr.length === 0 && manual.length === 0 && (
                        <p className="text-center text-xs text-gray-500 py-4">لا توجد محاضرات هذا الشهر</p>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {/* ── Modals ── */}

        {addLectureTeacher && (
          <AddLectureModal
            teacher={addLectureTeacher}
            onClose={() => setAddLectureTeacher(null)}
            onAdded={() => {
              queryClient.invalidateQueries({ queryKey: ['teacher-lecture-log'] });
              refetchManual();
              setExpandedTeacherId(addLectureTeacher.id);
            }}
          />
        )}

        {/* Confirm Delete Manual Lecture */}
        <ConfirmModal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeleteManual}
          title="حذف المحاضرة اليدوية"
          message={`هل تريد حذف محاضرة "${deleteTarget?.lecture_name}" بتاريخ ${deleteTarget?.lecture_date}؟`}
          confirmLabel="نعم، احذف المحاضرة"
          confirmVariant="danger"
          loading={isDeleting}
        />

        {/* Confirm Delete Session Lecture */}
        <ConfirmModal
          open={!!deleteSessionTarget}
          onClose={() => setDeleteSessionTarget(null)}
          onConfirm={handleDeleteSession}
          title="حذف محاضرة السنتر / الأونلاين"
          message={`هل تريد حذف هذه المحاضرة المنعقدة بتاريخ ${deleteSessionTarget?.session_date} واستبعادها نهائياً من حساب الراتب؟`}
          confirmLabel="نعم، احذف المحاضرة"
          confirmVariant="danger"
          loading={isDeletingSession}
        />

        {/* PDF Export Modal */}
        {pdfTeacher && (
          <TeacherReportModal
            isOpen={!!pdfTeacher}
            onClose={() => setPdfTeacher(null)}
            teacher={pdfTeacher}
            initialMode={pdfMode}
            initialMonth={selectedMonth}
          />
        )}
      </div>
    </AppShell>
  );
}
