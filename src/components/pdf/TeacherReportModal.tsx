import { useState, useRef, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X, Download, FileText, MapPin, Calendar, DollarSign,
  CheckCircle, ShieldCheck, Clock, BookOpen, User, Phone,
  Printer, Loader2, Sparkles, AlertCircle
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import toast from 'react-hot-toast';

const PRICE_PER_LECTURE = 100;

interface TeacherReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher?: {
    id: string;
    full_name: string;
    phone?: string;
    avatar_url?: string;
  } | null;
  teachersList?: any[];
  initialMode?: 'combined' | 'gps' | 'salary';
  initialMonth?: string; // YYYY-MM
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatTimeOnly(iso: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
}

function diffMinutes(start: string | null, end: string | null): string {
  if (!start || !end) return '—';
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return 'مشبوه';
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? `${h}س ${m}د` : `${m} دقيقة`;
}

const MONTH_NAMES_AR: Record<string, string> = {
  '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل',
  '05': 'مايو', '06': 'يونيو', '07': 'يوليو', '08': 'أغسطس',
  '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر',
};

export default function TeacherReportModal({
  isOpen,
  onClose,
  teacher: initialTeacher,
  teachersList,
  initialMode = 'combined',
  initialMonth,
}: TeacherReportModalProps) {
  const [mode, setMode] = useState<'combined' | 'gps' | 'salary'>(initialMode);

  // Month filter: default to current month or passed prop, or empty for all
  const now = new Date();
  const defaultCurrentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth || defaultCurrentMonth);
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch all teachers if not supplied
  const { data: fetchedTeachers = [] } = useQuery({
    queryKey: ['report-modal-all-teachers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, avatar_url')
        .eq('role', 'teacher')
        .order('full_name');
      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: isOpen,
  });

  const availableTeachers = teachersList && teachersList.length > 0 ? teachersList : fetchedTeachers;
  const [currentTeacherId, setCurrentTeacherId] = useState<string>(initialTeacher?.id || '');

  const effectiveTeacher =
    availableTeachers.find((t: any) => t.id === (currentTeacherId || initialTeacher?.id)) ||
    initialTeacher ||
    availableTeachers[0] ||
    null;

  const teacher = effectiveTeacher;

  const reportContainerRef = useRef<HTMLDivElement>(null);

  // Month range
  let monthStart = '';
  let monthEnd = '';
  if (selectedMonth) {
    const [yearStr, monthStr] = selectedMonth.split('-');
    monthStart = `${yearStr}-${monthStr}-01`;
    const lastDay = new Date(Number(yearStr), Number(monthStr), 0).getDate();
    monthEnd = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`;
  }

  // ── Queries ────────────────────────────────────────────────────────────────
  // 1. GPS Attendance
  const { data: gpsRecords = [], isLoading: gpsLoading } = useQuery({
    queryKey: ['report-teacher-gps', teacher?.id, selectedMonth],
    queryFn: async () => {
      if (!teacher?.id) return [];
      let query = supabase
        .from('teacher_attendance')
        .select('*')
        .eq('teacher_id', teacher.id)
        .order('date', { ascending: false })
        .order('check_in_at', { ascending: false });

      if (selectedMonth && monthStart && monthEnd) {
        query = query.gte('date', monthStart).lte('date', monthEnd);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: isOpen && !!teacher?.id && (mode === 'gps' || mode === 'combined'),
  });

  // 2. QR Lectures
  const { data: qrLectures = [], isLoading: qrLoading } = useQuery({
    queryKey: ['report-teacher-qr', teacher?.id, selectedMonth],
    queryFn: async () => {
      if (!teacher?.id) return [];
      let query = supabase
        .from('attendance_sessions')
        .select('id, group_id, session_date, notes, opened_at, saved_at, groups(id, name, is_online, session_price, subjects(name))')
        .not('saved_at', 'is', null)
        .eq('teacher_id', teacher.id)
        .order('session_date', { ascending: false });

      if (selectedMonth && monthStart && monthEnd) {
        query = query.gte('session_date', monthStart).lte('session_date', monthEnd);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).filter((s: any) => Boolean(s.saved_at)) as any[];
    },
    enabled: isOpen && !!teacher?.id && (mode === 'salary' || mode === 'combined'),
  });

  // 3. Manual Lectures
  const { data: manualLectures = [], isLoading: manualLoading } = useQuery({
    queryKey: ['report-teacher-manual', teacher?.id, selectedMonth],
    queryFn: async () => {
      if (!teacher?.id) return [];
      let query = supabase
        .from('teacher_lecture_log')
        .select('*')
        .eq('teacher_id', teacher.id)
        .order('lecture_date', { ascending: false });

      if (selectedMonth && monthStart && monthEnd) {
        query = query.gte('lecture_date', monthStart).lte('lecture_date', monthEnd);
      }

      const { data, error } = await query;
      if (error) {
        if (error.message.includes('relation') || error.code === '42P01') return [];
        throw error;
      }
      return (data || []) as any[];
    },
    enabled: isOpen && !!teacher?.id && (mode === 'salary' || mode === 'combined'),
  });

  if (!isOpen) return null;

  const isLoading = (mode === 'gps' && gpsLoading) ||
    (mode === 'salary' && (qrLoading || manualLoading)) ||
    (mode === 'combined' && (gpsLoading || qrLoading || manualLoading));

  // Deduplicate QR sessions by (group_id, session_date) so duplicate saves never overcount
  const uniqueQrLectures = useMemo(() => {
    const seen = new Set<string>();
    return qrLectures
      .filter((lec: any) => Boolean(lec.saved_at))
      .filter((lec: any) => {
        const gid = lec.group_id || lec.groups?.id || 'group';
        const key = `${gid}_${lec.session_date}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [qrLectures]);

  // Calculations
  const verifiedGpsCount = gpsRecords.filter((r) => r.is_verified).length;
  const checkedOutCount = gpsRecords.filter((r) => !!r.check_out_at).length;

  const totalQrSalary = uniqueQrLectures.reduce(
    (sum: number, l: any) => sum + (Number(l.groups?.session_price) || PRICE_PER_LECTURE),
    0
  );
  const totalManualSalary = manualLectures.reduce(
    (sum: number, l: any) => sum + (l.price_per_lecture ?? PRICE_PER_LECTURE),
    0
  );
  const totalLecturesCount = uniqueQrLectures.length + manualLectures.length;
  const grandTotalSalary = totalQrSalary + totalManualSalary;

  let monthLabel = 'كل السجلات';
  if (selectedMonth) {
    const [y, m] = selectedMonth.split('-');
    monthLabel = `${MONTH_NAMES_AR[m] || m} ${y}`;
  }

  // ── Download PDF Handler ─────────────────────────────────────────────────────
  const handleDownloadPDF = async () => {
    if (!reportContainerRef.current) return;
    setIsGenerating(true);
    const toastId = toast.loading('جاري توليد ملف الـ PDF عالي الدقة (صور نفس ديزاين التطبيق)...');

    try {
      const pageElements = reportContainerRef.current.querySelectorAll<HTMLElement>('.pdf-page-container');
      if (!pageElements.length) throw new Error('لا توجد صفحات لتصديرها');

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const pdfWidth = 210;
      const pdfHeight = 297;

      for (let i = 0; i < pageElements.length; i++) {
        if (i > 0) pdf.addPage('a4', 'portrait');

        const imgData = await toPng(pageElements[i], {
          quality: 0.98,
          pixelRatio: 2,
          backgroundColor: '#090d16',
          cacheBust: true,
        });

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      }

      const modeSlug = mode === 'gps' ? 'حضور_GPS' : mode === 'salary' ? 'رواتب_ومحاضرات' : 'تقرير_شامل';
      const cleanName = (teacher?.full_name || 'معلم').replace(/[\s/\\?%*:|"<>]/g, '_');
      const filename = `${cleanName}_${modeSlug}_${selectedMonth || 'عام'}.pdf`;

      pdf.save(filename);
      toast.success('✅ تم تحميل تقرير الـ PDF بنجاح بنفس ديزاين التطبيق', { id: toastId });
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'فشل توليد الـ PDF', { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4 overflow-y-auto" dir="rtl">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[95vh] overflow-hidden">

        {/* Modal Controls Bar */}
        <div className="p-4 bg-gray-900 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-100 flex items-center gap-2">
                تصدير تقرير PDF — {teacher?.full_name || 'اختر المعلم'}
              </h2>
              <p className="text-xs text-gray-400">
                تصميم صور احترافي فائق الدقة مطابق تماماً لديزاين التطبيق
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleDownloadPDF}
              loading={isGenerating}
              disabled={isLoading}
              variant="primary"
              leftIcon={<Download className="h-4 w-4" />}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30"
            >
              تحميل PDF الآن
            </Button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-gray-800 text-gray-400 hover:text-gray-100 hover:bg-gray-700 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filters & Mode Selection Row */}
        <div className="px-4 py-3 bg-gray-900/60 border-b border-gray-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Teacher Selector */}
          {availableTeachers.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-300 font-semibold flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-indigo-400" />
                المعلم:
              </label>
              <select
                value={teacher?.id || ''}
                onChange={(e) => setCurrentTeacherId(e.target.value)}
                className="bg-gray-800 text-gray-100 text-xs rounded-lg px-3 py-1.5 border border-gray-700 focus:outline-none focus:border-indigo-500 font-medium"
              >
                {availableTeachers.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Mode Switcher */}
          <div className="flex items-center gap-1.5 bg-gray-950 p-1 rounded-xl border border-gray-800">
            <button
              onClick={() => setMode('combined')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === 'combined'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              📑 التقرير الشامل (حضور + رواتب)
            </button>
            <button
              onClick={() => setMode('gps')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === 'gps'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              📍 حضور GPS فقط
            </button>
            <button
              onClick={() => setMode('salary')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === 'salary'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              💰 الرواتب والمحاضرات فقط
            </button>
          </div>

          {/* Month selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-400">تصفية الشهر:</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-gray-800 text-gray-100 text-xs rounded-lg px-2.5 py-1.5 border border-gray-700 focus:outline-none focus:border-indigo-500 font-mono"
            />
            {selectedMonth && (
              <button
                onClick={() => setSelectedMonth('')}
                className="text-xs text-indigo-400 hover:underline"
              >
                كل الأشهر
              </button>
            )}
          </div>
        </div>

        {/* Live Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gray-900/40 flex flex-col items-center gap-6">
          <p className="text-xs text-gray-400 flex items-center gap-1.5 self-start">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            معاينة حية للتقرير كما سيتم تصديره في ملف الـ PDF:
          </p>

          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-gray-400">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
              <p className="text-sm">جاري تجميع بيانات التقرير...</p>
            </div>
          ) : (
            /* PDF Canvas Container */
            <div ref={reportContainerRef} className="flex flex-col items-center gap-8 w-full max-w-[800px]">

              {/* ──────────────────────────────────────────────────────────────────
                  PAGE 1: GPS ATTENDANCE (if mode is 'gps' or 'combined')
                 ────────────────────────────────────────────────────────────────── */}
              {(mode === 'gps' || mode === 'combined') && (
                <div
                  className="pdf-page-container w-full rounded-2xl shadow-2xl p-7 border border-gray-800 space-y-6 flex flex-col justify-between"
                  style={{
                    width: '800px',
                    minHeight: '1130px',
                    backgroundColor: '#090d16',
                    color: '#f3f4f6',
                    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                >
                  <div className="space-y-6">
                    {/* Header Banner */}
                    <div className="flex items-center justify-between p-5 rounded-2xl bg-gradient-to-l from-indigo-950/70 via-gray-900 to-gray-900 border border-indigo-500/20">
                      <div className="flex items-center gap-4">
                        <img
                          src="/logo.png"
                          alt="Logo"
                          className="h-14 w-14 object-contain rounded-xl bg-gray-900/80 p-1.5 border border-indigo-500/30 shadow-md"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              منظومة المركز التعليمي
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              DOC-{teacher.id.slice(0, 6).toUpperCase()}
                            </span>
                          </div>
                          <h1 className="text-xl font-black text-gray-100 mt-1">
                            {mode === 'gps'
                              ? 'تقرير الحضور والانصراف الجغرافي (GPS)'
                              : 'التقرير الشامل — سجل الحضور والانصراف'}
                          </h1>
                          <p className="text-xs text-gray-400 mt-0.5">
                            سجل رسمي موثق بالحضور والانصراف الجغرافي بالسنتر
                          </p>
                        </div>
                      </div>

                      <div className="text-left text-xs space-y-1">
                        <div className="px-2.5 py-1 rounded-lg bg-gray-800/80 border border-gray-700/60 text-gray-300 font-medium">
                          الفترة: <span className="text-amber-400 font-bold">{monthLabel}</span>
                        </div>
                        <p className="text-[10px] text-gray-400 font-mono">
                          تاريخ الإصدار: {new Date().toLocaleDateString('ar-EG')}
                        </p>
                      </div>
                    </div>

                    {/* Teacher Identity Card */}
                    <div className="p-4 rounded-xl bg-gray-900/90 border border-gray-800 flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <div className="h-12 w-12 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center font-bold text-indigo-300 text-lg">
                          {teacher.full_name?.charAt(0) || 'م'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-gray-100">{teacher.full_name}</h2>
                            <span className="text-[10px] bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                              معلم معتمد ✅
                            </span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-gray-400 font-mono">
                            {teacher.phone && (
                              <span className="flex items-center gap-1" dir="ltr">
                                📞 {teacher.phone}
                              </span>
                            )}
                            <span>معرّف: #{teacher.id.slice(0, 8)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-left bg-gray-950/60 px-4 py-2 rounded-xl border border-gray-800">
                        <p className="text-[10px] text-gray-400">إجمالي أيام الحضور</p>
                        <p className="text-xl font-black text-indigo-400 font-mono">{gpsRecords.length} يوم</p>
                      </div>
                    </div>

                    {/* GPS Stats Row */}
                    <div className="grid grid-cols-4 gap-3">
                      <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-gray-400 block mb-1">إجمالي التسجيلات</span>
                        <span className="text-xl font-bold text-indigo-300 font-mono">{gpsRecords.length}</span>
                      </div>
                      <div className="bg-emerald-950/30 border border-emerald-500/20 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-emerald-400 block mb-1">موثّق داخل السنتر</span>
                        <span className="text-xl font-bold text-emerald-300 font-mono">{verifiedGpsCount}</span>
                      </div>
                      <div className="bg-amber-950/30 border border-amber-500/20 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-amber-400 block mb-1">انصراف مكتمل</span>
                        <span className="text-xl font-bold text-amber-300 font-mono">{checkedOutCount}</span>
                      </div>
                      <div className="bg-purple-950/30 border border-purple-500/20 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-purple-400 block mb-1">نسبة التوثيق</span>
                        <span className="text-xl font-bold text-purple-300 font-mono">
                          {gpsRecords.length > 0 ? `${Math.round((verifiedGpsCount / gpsRecords.length) * 100)}%` : '—'}
                        </span>
                      </div>
                    </div>

                    {/* GPS Records Table */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-gray-300 flex items-center gap-1.5 uppercase tracking-wider">
                          <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                          بيان الحضور والانصراف اليومي المفصّل
                        </h3>
                        <span className="text-[11px] text-gray-400">{gpsRecords.length} سجل مسجل</span>
                      </div>

                      <div className="border border-gray-800 rounded-xl overflow-hidden bg-gray-900/50">
                        <table className="w-full text-xs text-right border-collapse">
                          <thead>
                            <tr className="bg-gray-900 border-b border-gray-800 text-gray-400 font-semibold text-[11px]">
                              <th className="py-2.5 px-3">م</th>
                              <th className="py-2.5 px-3">التاريخ واليوم</th>
                              <th className="py-2.5 px-3 text-center">وقت الحضور</th>
                              <th className="py-2.5 px-3 text-center">وقت الانصراف</th>
                              <th className="py-2.5 px-3 text-center">المدة بالسنتر</th>
                              <th className="py-2.5 px-3 text-center">توثيق GPS</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-800/60">
                            {gpsRecords.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-8 text-center text-gray-500">
                                  لا توجد سجلات حضور GPS مسجلة لهذه الفترة
                                </td>
                              </tr>
                            ) : (
                              gpsRecords.slice(0, 15).map((ci, idx) => (
                                <tr key={ci.id} className="hover:bg-gray-800/40">
                                  <td className="py-2 px-3 text-gray-500 font-mono text-[10px]">{idx + 1}</td>
                                  <td className="py-2 px-3 font-mono font-medium text-gray-200">
                                    {formatDate(ci.date)}
                                  </td>
                                  <td className="py-2 px-3 text-center font-mono font-bold text-emerald-400">
                                    {formatTimeOnly(ci.check_in_at)}
                                  </td>
                                  <td className="py-2 px-3 text-center font-mono font-bold text-red-400">
                                    {formatTimeOnly(ci.check_out_at)}
                                  </td>
                                  <td className="py-2 px-3 text-center font-mono text-amber-300 font-medium">
                                    {diffMinutes(ci.check_in_at, ci.check_out_at)}
                                  </td>
                                  <td className="py-2 px-3 text-center">
                                    {ci.is_verified ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 font-medium">
                                        ✓ داخل السنتر {ci.check_in_distance_m !== null ? `(${ci.check_in_distance_m}م)` : ''}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-500/40 font-medium">
                                        ⚠️ خارج النطاق
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      {gpsRecords.length > 15 && (
                        <p className="text-[10px] text-gray-500 text-center">
                          * تم عرض أحدث 15 سجل في هذه الصفحة من إجمالي {gpsRecords.length} سجل
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Page Footer */}
                  <div className="pt-4 border-t border-gray-800/80 flex items-center justify-between text-[11px] text-gray-400">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      <span>تقرير معتمد ومستخرج إلكترونياً من منصة السنتر التعليمي</span>
                    </div>
                    <div className="flex items-center gap-6">
                      <span>توقيع المعلم: ______________</span>
                      <span>ختم الإدارة: ______________</span>
                      <span className="font-mono text-gray-400">صفحة 1 {mode === 'combined' ? 'من 2' : 'من 1'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ──────────────────────────────────────────────────────────────────
                  PAGE 2: SALARY & LECTURES (if mode is 'salary' or 'combined')
                 ────────────────────────────────────────────────────────────────── */}
              {(mode === 'salary' || mode === 'combined') && (
                <div
                  className="pdf-page-container w-full rounded-2xl shadow-2xl p-7 border border-gray-800 space-y-6 flex flex-col justify-between"
                  style={{
                    width: '800px',
                    minHeight: '1130px',
                    backgroundColor: '#090d16',
                    color: '#f3f4f6',
                    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  }}
                >
                  <div className="space-y-6">
                    {/* Header Banner */}
                    <div className="flex items-center justify-between p-5 rounded-2xl bg-gradient-to-l from-amber-950/70 via-gray-900 to-gray-900 border border-amber-500/20">
                      <div className="flex items-center gap-4">
                        <img
                          src="/logo.png"
                          alt="Logo"
                          className="h-14 w-14 object-contain rounded-xl bg-gray-900/80 p-1.5 border border-amber-500/30 shadow-md"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              الإدارة المالية
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              FIN-{teacher.id.slice(0, 6).toUpperCase()}
                            </span>
                          </div>
                          <h1 className="text-xl font-black text-gray-100 mt-1">
                            {mode === 'salary'
                              ? 'كشف حساب المحاضرات والراتب الشهري'
                              : 'التقرير الشامل — كشف المحاضرات والراتب'}
                          </h1>
                          <p className="text-xs text-gray-400 mt-0.5">
                            بيان تفصيلي بالمحاضرات المنعقدة والمستحقات المالية
                          </p>
                        </div>
                      </div>

                      <div className="text-left text-xs space-y-1">
                        <div className="px-2.5 py-1 rounded-lg bg-gray-800/80 border border-gray-700/60 text-gray-300 font-medium">
                          الفترة: <span className="text-amber-400 font-bold">{monthLabel}</span>
                        </div>
                        <p className="text-[10px] text-gray-400 font-mono">
                          سعر المحاضرة: <span className="text-emerald-400 font-bold">حسب المجموعة</span>
                        </p>
                      </div>
                    </div>

                    {/* Teacher Identity & Salary Total Card */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2 p-4 rounded-xl bg-gray-900/90 border border-gray-800 flex items-center gap-3.5">
                        <div className="h-12 w-12 rounded-full bg-amber-600/30 border border-amber-500/40 flex items-center justify-center font-bold text-amber-300 text-lg">
                          {teacher.full_name?.charAt(0) || 'م'}
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-gray-100">{teacher.full_name}</h2>
                          <p className="text-xs text-gray-400 font-mono mt-0.5">
                            {teacher.phone ? `هاتف: ${teacher.phone}` : `معلم بالمركز`} — كود: #{teacher.id.slice(0, 8)}
                          </p>
                          <p className="text-[11px] text-indigo-400 mt-1">
                            إجمالي المحاضرات المحتسبة: <span className="font-bold font-mono">{totalLecturesCount} محاضرة</span>
                          </p>
                        </div>
                      </div>

                      {/* Golden Salary Box */}
                      <div className="p-4 rounded-xl bg-gradient-to-br from-amber-950/60 to-gray-900 border-2 border-amber-500/40 text-center flex flex-col justify-center shadow-lg shadow-amber-950/30">
                        <span className="text-[11px] font-bold text-amber-300/80 uppercase">صافي الراتب المستحق</span>
                        <span className="text-2xl font-black text-amber-400 font-mono mt-0.5">
                          {grandTotalSalary.toLocaleString('ar-EG')}
                        </span>
                        <span className="text-[10px] text-gray-400">جنيه مصري</span>
                      </div>
                    </div>

                    {/* Stats Breakdown */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-indigo-400 block mb-1">محاضرات QR والسنتر</span>
                        <span className="text-lg font-bold text-indigo-200 font-mono">
                          {uniqueQrLectures.length} محاضرة ({totalQrSalary.toLocaleString('ar-EG')} ج)
                        </span>
                      </div>
                      <div className="bg-emerald-950/30 border border-emerald-500/20 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-emerald-400 block mb-1">محاضرات مضافة يدوياً</span>
                        <span className="text-lg font-bold text-emerald-200 font-mono">
                          {manualLectures.length} محاضرة ({totalManualSalary.toLocaleString('ar-EG')} ج)
                        </span>
                      </div>
                      <div className="bg-amber-950/30 border border-amber-500/20 rounded-xl p-3 text-center">
                        <span className="text-[11px] text-amber-400 block mb-1">إجمالي المحاضرات</span>
                        <span className="text-lg font-bold text-amber-200 font-mono">
                          {totalLecturesCount} محاضرة
                        </span>
                      </div>
                    </div>

                    {/* Lectures Table */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-gray-300 flex items-center gap-1.5 uppercase tracking-wider">
                          <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                          بيان المحاضرات المنعقدة وتفاصيل الحساب
                        </h3>
                        <span className="text-[11px] text-gray-400">
                          {totalLecturesCount} محاضرة مسجلة
                        </span>
                      </div>

                      <div className="border border-gray-800 rounded-xl overflow-hidden bg-gray-900/50">
                        <table className="w-full text-xs text-right border-collapse">
                          <thead>
                            <tr className="bg-gray-900 border-b border-gray-800 text-gray-400 font-semibold text-[11px]">
                              <th className="py-2.5 px-3">م</th>
                              <th className="py-2.5 px-3">التاريخ</th>
                              <th className="py-2.5 px-3">المحاضرة / المجموعة</th>
                              <th className="py-2.5 px-3 text-center">النوع</th>
                              <th className="py-2.5 px-3">ملاحظات</th>
                              <th className="py-2.5 px-3 text-center">المستحق</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-800/60">
                            {totalLecturesCount === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-8 text-center text-gray-500">
                                  لا توجد محاضرات مسجلة لهذا المعلم في هذه الفترة
                                </td>
                              </tr>
                            ) : (
                              <>
                                {/* QR Sessions */}
                                {uniqueQrLectures.slice(0, 8).map((lec, idx) => (
                                  <tr key={`qr-${lec.id}`} className="hover:bg-gray-800/40">
                                    <td className="py-2 px-3 text-gray-500 font-mono text-[10px]">{idx + 1}</td>
                                    <td className="py-2 px-3 font-mono font-medium text-gray-200">
                                      {lec.session_date}
                                    </td>
                                    <td className="py-2 px-3 font-semibold text-gray-100">
                                      {lec.groups?.name || 'محاضرة سنتر'}
                                      {lec.groups?.subjects?.name && (
                                        <span className="text-[10px] text-gray-400 mr-1.5">
                                          ({lec.groups.subjects.name})
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      {lec.groups?.is_online ? (
                                        <span className="text-[10px] text-cyan-300 bg-cyan-950/70 border border-cyan-500/30 px-1.5 py-0.5 rounded font-medium">
                                          أونلاين 🌐
                                        </span>
                                      ) : (
                                        <span className="text-[10px] text-indigo-300 bg-indigo-950/70 border border-indigo-500/30 px-1.5 py-0.5 rounded font-medium">
                                          سنتر 🏫
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 px-3 text-gray-400 text-[11px] truncate max-w-[150px]">
                                      {lec.notes || '—'}
                                    </td>
                                    <td className="py-2 px-3 text-center font-mono font-bold text-amber-400">
                                      {lec.groups?.session_price ?? PRICE_PER_LECTURE} ج
                                    </td>
                                  </tr>
                                ))}

                                {/* Manual Sessions */}
                                {manualLectures.slice(0, 8).map((lec, idx) => (
                                  <tr key={`man-${lec.id}`} className="hover:bg-gray-800/40 bg-emerald-950/10">
                                    <td className="py-2 px-3 text-gray-500 font-mono text-[10px]">{uniqueQrLectures.length + idx + 1}</td>
                                    <td className="py-2 px-3 font-mono font-medium text-emerald-300">
                                      {lec.lecture_date}
                                    </td>
                                    <td className="py-2 px-3 font-semibold text-gray-100">
                                      {lec.lecture_name}
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <span className="text-[10px] text-emerald-300 bg-emerald-950/70 border border-emerald-500/30 px-1.5 py-0.5 rounded font-medium">
                                        يدوي 📝
                                      </span>
                                    </td>
                                    <td className="py-2 px-3 text-gray-400 text-[11px] truncate max-w-[150px]">
                                      {lec.notes || 'إضافة يدوية'}
                                    </td>
                                    <td className="py-2 px-3 text-center font-mono font-bold text-amber-400">
                                      {lec.price_per_lecture ?? PRICE_PER_LECTURE} ج
                                    </td>
                                  </tr>
                                ))}
                              </>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Page Footer & Signatures */}
                  <div className="pt-4 border-t border-gray-800/80 flex items-center justify-between text-[11px] text-gray-400">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-amber-400" />
                      <span>كشف حساب مالي رسمي معتمد لصرف المستحقات</span>
                    </div>
                    <div className="flex items-center gap-6">
                      <span>توقيع المحاسب: ______________</span>
                      <span>استلام المعلم: ______________</span>
                      <span className="font-mono text-gray-400">صفحة {mode === 'combined' ? '2 من 2' : '1 من 1'}</span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 bg-gray-900 border-t border-gray-800 flex items-center justify-between shrink-0">
          <div className="text-xs text-gray-400 flex items-center gap-2">
            <span>✨ سيتم تنزيل ملف PDF يتكون من صفحات بصور عالية الجودة مطابقة للشاشة</span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose}>
              إغلاق
            </Button>
            <Button
              onClick={handleDownloadPDF}
              loading={isGenerating}
              disabled={isLoading}
              variant="primary"
              leftIcon={<Download className="h-4 w-4" />}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              تحميل PDF الآن
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}
