import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users, Calendar, Clock, MapPin, ExternalLink, CheckCircle,
  ShieldCheck, Trash2, Edit2, X, Save, ChevronRight,
  BookOpen, GraduationCap, ArrowLeft, FileDown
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
import { getRobustCurrentPosition, parseCoordinates } from '../../utils/geolocation';
import { generateTeacherPDF } from '../../utils/generateTeacherPDF';
import TeacherReportModal from '../../components/pdf/TeacherReportModal';
import toast from 'react-hot-toast';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTimeOnly(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function diffMinutes(start: string | null, end: string | null): string {
  if (!start || !end) return '—';
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return '⚠️ مشبوه';
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? `${h}س ${m}د` : `${m} دقيقة`;
}

// Convert ISO datetime to local datetime-local input value
function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ─── Edit Record Modal ────────────────────────────────────────────────────────
function EditCheckInModal({
  record,
  onClose,
  onSaved,
}: {
  record: any;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [checkIn, setCheckIn] = useState(toDatetimeLocal(record.check_in_at));
  const [checkOut, setCheckOut] = useState(toDatetimeLocal(record.check_out_at));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates: any = {
        check_in_at: checkIn ? new Date(checkIn).toISOString() : null,
        check_out_at: checkOut ? new Date(checkOut).toISOString() : null,
      };
      const { error } = await supabase
        .from('teacher_attendance')
        .update(updates)
        .eq('id', record.id);
      if (error) throw error;
      toast.success('✅ تم تعديل السجل بنجاح');
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'فشل التعديل');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-100 flex items-center gap-2">
            <Edit2 className="h-4 w-4 text-indigo-400" />
            تعديل وقت الحضور والانصراف
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-gray-400">
          المدرس: <span className="text-gray-200 font-semibold">{record.profiles?.full_name}</span>
          {' — '}
          التاريخ: <span className="text-indigo-400 font-mono">{record.date}</span>
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">⏱ وقت الحضور</label>
            <input
              type="datetime-local"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">👋 وقت الانصراف</label>
            <input
              type="datetime-local"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={() => setCheckOut('')}
              className="text-xs text-red-400 hover:underline mt-1"
            >
              مسح وقت الانصراف (لا يزال بالسنتر)
            </button>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button onClick={handleSave} loading={saving} leftIcon={<Save className="h-4 w-4" />} className="flex-1">
            حفظ التعديل
          </Button>
          <Button variant="secondary" onClick={onClose} className="flex-1">إلغاء</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Teacher Detail Drawer ────────────────────────────────────────────────────
function TeacherDetailDrawer({
  teacher,
  allCheckIns,
  onClose,
  onOpenPdf,
}: {
  teacher: any;
  allCheckIns: any[];
  onClose: () => void;
  onOpenPdf: (teacher: any, mode: 'gps' | 'salary' | 'combined') => void;
}) {
  const teacherCheckIns = allCheckIns.filter((c) => c.teacher_id === teacher.id);

  // Fetch teacher groups and students
  const { data: groups = [], isLoading: groupsLoading } = useQuery({
    queryKey: ['teacher-groups-detail', teacher.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('id, name, subjects(name), classes(name)')
        .eq('teacher_id', teacher.id)
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ['teacher-students-detail', teacher.id],
    queryFn: async () => {
      if (!groups.length) return [];
      const groupIds = (groups as any[]).map((g: any) => g.id);
      const { data, error } = await supabase
        .from('student_groups')
        .select('profiles(id, full_name, phone), group_id')
        .in('group_id', groupIds);
      if (error) throw error;
      return data || [];
    },
    enabled: groups.length > 0,
  });

  // Fetch lectures (attendance_sessions)
  const { data: rawLectures = [], isLoading: lecturesLoading } = useQuery({
    queryKey: ['teacher-lectures-detail', teacher.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_sessions')
        .select('id, group_id, session_date, notes, opened_at, saved_at, groups(id, name, session_price, subjects(name))')
        .not('saved_at', 'is', null)
        .eq('teacher_id', teacher.id)
        .order('session_date', { ascending: false });
      if (error) throw error;
      return (data || []).filter((l: any) => Boolean(l.saved_at)) as any[];
    },
  });

  const lectures = useMemo(() => {
    const seen = new Set<string>();
    return (rawLectures as any[])
      .filter((l: any) => Boolean(l.saved_at))
      .filter((l: any) => {
        const gid = l.group_id || l.groups?.id || 'group';
        const key = `${gid}_${l.session_date}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [rawLectures]);

  const uniqueStudents = Array.from(
    new Map((students as any[]).map((s: any) => [s.profiles?.id, s.profiles])).values()
  ).filter(Boolean);

  return (
    <div className="fixed inset-0 z-40 flex">
      {/* Overlay */}
      <div className="flex-1 bg-black/50" onClick={onClose} />
      {/* Panel */}
      <div className="w-full max-w-xl bg-gray-950 border-r border-gray-800 shadow-2xl flex flex-col overflow-hidden" dir="rtl">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-800 flex items-center justify-between gap-3 bg-gray-900">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onClose} className="text-gray-400 hover:text-gray-100">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <Avatar name={teacher.full_name} src={teacher.avatar_url} size="md" />
            <div className="min-w-0">
              <h2 className="font-bold text-gray-100 text-base sm:text-lg truncate">{teacher.full_name}</h2>
              {teacher.phone && (
                <p className="text-xs text-gray-400 font-mono" dir="ltr">{teacher.phone}</p>
              )}
            </div>
          </div>

          {/* Export PDF Button */}
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<FileDown className="h-4 w-4 text-indigo-400" />}
            onClick={() => onOpenPdf(teacher, 'combined')}
            className="border-indigo-500/30 text-indigo-300 hover:bg-indigo-950/60 shrink-0 shadow-sm"
          >
            تقرير PDF
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-indigo-950/40 border border-indigo-500/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-indigo-300">{(groups as any[]).length}</p>
              <p className="text-xs text-gray-400 mt-0.5">مجموعة</p>
            </div>
            <div className="bg-emerald-950/40 border border-emerald-500/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-emerald-300">{uniqueStudents.length}</p>
              <p className="text-xs text-gray-400 mt-0.5">طالب</p>
            </div>
            <div className="bg-amber-950/40 border border-amber-500/20 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-amber-300">{(lectures as any[]).length}</p>
              <p className="text-xs text-gray-400 mt-0.5">محاضرة</p>
            </div>
          </div>

          {/* GPS Check-ins */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-400" />
                سجل الحضور والانصراف GPS ({teacherCheckIns.length})
              </h3>
              <button
                onClick={() => onOpenPdf(teacher, 'gps')}
                className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold transition-colors"
                title="تصدير كشف الحضور إلى PDF"
              >
                <FileDown className="h-3.5 w-3.5" />
                تحميل PDF للحضور
              </button>
            </div>
            {teacherCheckIns.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-3">لا توجد سجلات</p>
            ) : (
              <div className="space-y-2">
                {teacherCheckIns.map((ci: any) => (
                  <div key={ci.id} className="bg-gray-900 rounded-xl p-3 border border-gray-800 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-indigo-400 font-semibold">{ci.date}</span>
                      {ci.is_verified
                        ? <Badge variant="success" size="sm">GPS موثّق ✅</Badge>
                        : <Badge variant="warning" size="sm">خارج النطاق ⚠️</Badge>
                      }
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-gray-300">
                      <span>الحضور: <b className="text-emerald-400">{formatTimeOnly(ci.check_in_at)}</b></span>
                      <span>الانصراف: <b className="text-red-400">{formatTimeOnly(ci.check_out_at)}</b></span>
                    </div>
                    {ci.check_out_at && (
                      <p className="text-gray-500 mt-0.5">
                        المدة: <span className="text-amber-400 font-semibold">{diffMinutes(ci.check_in_at, ci.check_out_at)}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Groups */}
          <section>
            <h3 className="text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-purple-400" />
              المجموعات ({(groups as any[]).length})
            </h3>
            {groupsLoading ? (
              <p className="text-xs text-gray-500">جاري التحميل...</p>
            ) : (groups as any[]).length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-3">لا توجد مجموعات</p>
            ) : (
              <div className="space-y-1.5">
                {(groups as any[]).map((g: any) => (
                  <div key={g.id} className="bg-gray-900 rounded-lg px-3 py-2 border border-gray-800 flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-200">{g.name}</span>
                    <div className="flex items-center gap-1.5">
                      {g.subjects?.name && <Badge variant="purple" size="sm">{g.subjects.name}</Badge>}
                      {g.classes?.name && <Badge variant="default" size="sm">{g.classes.name}</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Students */}
          <section>
            <h3 className="text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-emerald-400" />
              الطلاب ({uniqueStudents.length})
            </h3>
            {studentsLoading ? (
              <p className="text-xs text-gray-500">جاري التحميل...</p>
            ) : uniqueStudents.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-3">لا يوجد طلاب</p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {uniqueStudents.map((s: any) => (
                  <div key={s.id} className="bg-gray-900 rounded-lg px-3 py-2 border border-gray-800 flex items-center gap-2 text-xs">
                    <Avatar name={s.full_name} size="xs" />
                    <span className="text-gray-200 truncate">{s.full_name}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Lectures */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-400" />
                المحاضرات ({(lectures as any[]).length})
              </h3>
              <button
                onClick={() => onOpenPdf(teacher, 'salary')}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold transition-colors"
                title="تصدير كشف المحاضرات والراتب إلى PDF"
              >
                <FileDown className="h-3.5 w-3.5" />
                تحميل PDF للمحاضرات
              </button>
            </div>
            {lecturesLoading ? (
              <p className="text-xs text-gray-500">جاري التحميل...</p>
            ) : (lectures as any[]).length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-3">لا توجد محاضرات مسجلة</p>
            ) : (
              <div className="space-y-2">
                {(lectures as any[]).map((lec: any) => (
                  <div key={lec.id} className="bg-gray-900 rounded-xl p-3 border border-gray-800 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-200">{lec.groups?.name || '—'}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-amber-300 font-bold bg-amber-950/40 border border-amber-500/20 px-1.5 py-0.5 rounded text-[11px]">
                          {lec.groups?.session_price || 100} ج
                        </span>
                        <span className="font-mono text-indigo-400">{lec.session_date}</span>
                      </div>
                    </div>
                    {lec.groups?.subjects?.name && (
                      <p className="text-gray-500 mt-0.5">{lec.groups.subjects.name}</p>
                    )}
                    {lec.notes && (
                      <p className="text-gray-400 mt-1.5 bg-gray-800/60 rounded p-2 leading-relaxed">
                        📝 {lec.notes}
                      </p>
                    )}
                    <div className="flex gap-3 mt-1.5 text-gray-500">
                      {lec.opened_at && <span>فتح: {formatTimeOnly(lec.opened_at)}</span>}
                      {lec.saved_at && <span>حفظ: {formatTimeOnly(lec.saved_at)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TeacherMonitoringPage() {
  const queryClient = useQueryClient();
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // GPS Setup state
  const [savingLocation, setSavingLocation] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [radiusInput, setRadiusInput] = useState('300');

  // Modals
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [editRecord, setEditRecord] = useState<any | null>(null);
  const [deleteRecord, setDeleteRecord] = useState<any | null>(null);
  const [isDeletingRecord, setIsDeletingRecord] = useState(false);
  const [selectedTeacherDetail, setSelectedTeacherDetail] = useState<any | null>(null);
  const [pdfTeacher, setPdfTeacher] = useState<any | null>(null);
  const [pdfInitialMode, setPdfInitialMode] = useState<'combined' | 'gps' | 'salary'>('combined');

  // ── Queries ──────────────────────────────────────────────────────────────
  const { data: appSettings = {}, refetch: refetchSettings } = useQuery({
    queryKey: ['admin-app-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('app_settings').select('*');
      const map: Record<string, string> = {};
      (data || []).forEach((row: any) => { map[row.key] = row.value; });
      return map;
    },
  });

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

  const { data: checkIns = [], isLoading, refetch: refetchCheckIns } = useQuery({
    queryKey: ['monitoring-checkins', selectedTeacherId, selectedDate],
    queryFn: async () => {
      let query = supabase
        .from('teacher_attendance')
        .select('*, profiles(id, full_name, phone, avatar_url)')
        .order('date', { ascending: false })
        .order('check_in_at', { ascending: false });

      if (selectedTeacherId) query = query.eq('teacher_id', selectedTeacherId);
      if (selectedDate) query = query.eq('date', selectedDate);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleClearAll = async () => {
    setIsClearing(true);
    try {
      await supabase.from('attendance_records').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('attendance_sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('teacher_attendance').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      queryClient.invalidateQueries({ queryKey: ['admin-lecture-monitoring'] });
      queryClient.invalidateQueries({ queryKey: ['monitoring-checkins'] });
      toast.success('✅ تم مسح جميع السجلات');
      setClearConfirmOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'فشل المسح');
    } finally {
      setIsClearing(false);
    }
  };

  const handleDeleteSingle = async () => {
    if (!deleteRecord) return;
    setIsDeletingRecord(true);
    try {
      const { error } = await supabase.from('teacher_attendance').delete().eq('id', deleteRecord.id);
      if (error) throw error;
      toast.success('✅ تم حذف السجل');
      queryClient.invalidateQueries({ queryKey: ['monitoring-checkins'] });
      setDeleteRecord(null);
    } catch (err: any) {
      toast.error(err.message || 'فشل الحذف');
    } finally {
      setIsDeletingRecord(false);
    }
  };

  const handleSetCurrentLocation = async () => {
    setSavingLocation(true);
    try {
      const pos = await getRobustCurrentPosition();
      const lat = pos.coords.latitude.toString();
      const lng = pos.coords.longitude.toString();
      await supabase.from('app_settings').upsert([
        { key: 'center_lat', value: lat },
        { key: 'center_lng', value: lng },
        { key: 'center_radius_m', value: radiusInput || '300' },
      ]);
      await refetchSettings();
      queryClient.invalidateQueries({ queryKey: ['app-settings'] });
      toast.success(`✅ تم تعيين الموقع (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`);
    } catch (err: any) {
      toast.error(err.message || 'فشل تحديد الموقع');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleSaveManualCoords = async () => {
    if (!manualInput.trim()) { toast.error('أدخل الإحداثيات أولاً'); return; }
    const coords = parseCoordinates(manualInput);
    if (!coords) { toast.error('إحداثيات غير صحيحة. مثال: 30.0444, 31.2357'); return; }
    setSavingLocation(true);
    try {
      await supabase.from('app_settings').upsert([
        { key: 'center_lat', value: coords.lat.toString() },
        { key: 'center_lng', value: coords.lng.toString() },
        { key: 'center_radius_m', value: radiusInput || '300' },
      ]);
      await refetchSettings();
      queryClient.invalidateQueries({ queryKey: ['app-settings'] });
      toast.success(`✅ تم حفظ الموقع (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`);
      setManualInput('');
    } catch (err: any) {
      toast.error(err.message || 'فشل الحفظ');
    } finally {
      setSavingLocation(false);
    }
  };

  // ── Stats ─────────────────────────────────────────────────────────────────
  const todayStr = new Date().toISOString().split('T')[0];
  const todayCheckInsCount = checkIns.filter((c) => c.date === todayStr).length;
  const verifiedGpsCount = checkIns.filter((c) => c.is_verified).length;
  const checkedOutCount = checkIns.filter((c: any) => !!c.check_out_at).length;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <AppShell title="متابعة حضور المدرسين (GPS)">
      <div className="space-y-6 page-enter">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-indigo-400" />
              متابعة حضور وانصراف المدرسين (GPS)
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              سجل كامل بحضور وانصراف المدرسين. اضغط على أي مدرس لعرض تفاصيله الكاملة.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<FileDown className="h-4 w-4" />}
              onClick={() => {
                setPdfTeacher(teachers[0] || null);
                setPdfInitialMode('combined');
              }}
              className="bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/30 font-semibold"
            >
              تحميل تقرير PDF
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => setClearConfirmOpen(true)}
            >
              مسح جميع السجلات
            </Button>
          </div>
        </div>

        {/* GPS Setup Card */}
        <Card className={`p-4 border ${
          appSettings.center_lat && appSettings.center_lat !== '0'
            ? 'bg-gray-900 border-gray-800'
            : 'bg-amber-950/20 border-amber-500/40'
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-gray-100 text-sm">إعداد موقع السنتر (GPS)</h3>
                {appSettings.center_lat && appSettings.center_lat !== '0'
                  ? <Badge variant="success" size="sm">مفعّل ✅</Badge>
                  : <Badge variant="warning" size="sm">غير محدد ⚠️</Badge>
                }
              </div>
              <p className="text-xs text-gray-400">
                {appSettings.center_lat && appSettings.center_lat !== '0' ? (
                  <>
                    الموقع: <span className="font-mono text-emerald-400">{parseFloat(appSettings.center_lat).toFixed(5)}, {parseFloat(appSettings.center_lng).toFixed(5)}</span>
                    {' — النطاق: '}
                    <span className="font-mono text-amber-400">{appSettings.center_radius_m || 300} متر</span>
                  </>
                ) : (
                  <span className="text-amber-400">⚠️ لم يتم تحديد موقع السنتر بعد!</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="number"
                value={radiusInput}
                onChange={(e) => setRadiusInput(e.target.value)}
                placeholder="300"
                className="w-24 bg-gray-800 text-xs px-2.5 py-1.5 rounded-lg border border-gray-700 text-gray-100 focus:outline-none font-mono"
                title="النطاق بالمتر"
              />
              <Button size="sm" loading={savingLocation} leftIcon={<MapPin className="h-4 w-4" />} onClick={handleSetCurrentLocation}>
                موقعي الحالي
              </Button>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-800 flex flex-col sm:flex-row items-center gap-2.5">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="أو الصق إحداثيات السنتر من Google Maps (مثال: 30.0444, 31.2357)..."
              className="flex-1 w-full bg-gray-800 text-xs px-3 py-2 rounded-lg border border-gray-700 text-gray-100 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
            />
            <Button size="sm" variant="secondary" loading={savingLocation} onClick={handleSaveManualCoords} className="w-full sm:w-auto text-xs shrink-0">
              حفظ يدوياً
            </Button>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="المدرسين" value={teachers.length} icon={<Users className="h-6 w-6" />} color="indigo" />
          <StatCard label="حضور اليوم" value={todayCheckInsCount} icon={<Clock className="h-6 w-6" />} color="violet" />
          <StatCard label="موثّق GPS" value={verifiedGpsCount} icon={<MapPin className="h-6 w-6" />} color="emerald" />
          <StatCard label="تم الانصراف" value={checkedOutCount} icon={<CheckCircle className="h-6 w-6" />} color="orange" />
        </div>

        {/* Teachers Quick List (clickable) */}
        <Card>
          <CardHeader title="المدرسون — اضغط لعرض التفاصيل أو تحميل PDF" icon={<Users className="h-5 w-5" />} />
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {teachers.map((t: any) => {
              const teacherTodayCI = checkIns.filter((c) => c.teacher_id === t.id && c.date === todayStr);
              const isHereToday = teacherTodayCI.length > 0;
              const stillIn = teacherTodayCI.some((c) => !c.check_out_at);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-gray-900 border border-gray-800 hover:border-indigo-500/50 hover:bg-gray-800/70 transition-all text-right group"
                >
                  <button
                    onClick={() => setSelectedTeacherDetail(t)}
                    className="flex items-center gap-2 flex-1 min-w-0"
                  >
                    <Avatar name={t.full_name} src={t.avatar_url} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-200 truncate group-hover:text-white">{t.full_name}</p>
                      {isHereToday ? (
                        <span className={`text-[10px] font-medium ${stillIn ? 'text-emerald-400' : 'text-gray-500'}`}>
                          {stillIn ? '🟢 بالسنتر الآن' : '✔️ انصرف اليوم'}
                        </span>
                      ) : (
                        <span className="text-[10px] text-gray-600">لم يحضر اليوم</span>
                      )}
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPdfTeacher(t);
                      setPdfInitialMode('combined');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-950/70 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-900 hover:text-white transition-all shrink-0 text-xs font-semibold flex items-center gap-1 shadow-sm"
                    title="تحميل تقرير PDF لهذا المدرس"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Filters */}
        <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-64">
            <Select
              label="تصفية حسب المدرس"
              options={[
                { value: '', label: 'كل المدرسين' },
                ...teachers.map((t: any) => ({ value: t.id, label: t.full_name }))
              ]}
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="block text-xs font-medium text-gray-300 mb-1">تصفية حسب التاريخ</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-gray-800 text-gray-100 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 mt-auto pt-2 sm:pt-0 flex-wrap">
            {selectedDate && <button onClick={() => setSelectedDate('')} className="text-xs text-indigo-400 hover:underline">عرض كل التواريخ</button>}
            {selectedTeacherId && <button onClick={() => setSelectedTeacherId('')} className="text-xs text-indigo-400 hover:underline">عرض كل المدرسين</button>}
            {selectedTeacherId && (
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<FileDown className="h-4 w-4 text-indigo-400" />}
                onClick={() => {
                  const t = teachers.find((x: any) => x.id === selectedTeacherId);
                  if (t) {
                    setPdfTeacher(t);
                    setPdfInitialMode('combined');
                  }
                }}
                className="border-indigo-500/30 text-indigo-300 hover:bg-indigo-950/60 text-xs"
              >
                تحميل PDF للمدرس المختار
              </Button>
            )}
          </div>
        </div>

        {/* Records Feed */}
        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : checkIns.length === 0 ? (
          <Card className="text-center py-16 text-gray-500">
            <MapPin className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لا توجد تسجيلات مطابقة</p>
            <p className="text-xs text-gray-500 mt-1">يتم التسجيل تلقائياً عند حضور المدرس عبر GPS.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {checkIns.map((ci: any) => {
              const teacher = ci.profiles;
              return (
                <Card key={ci.id} className="border-gray-800 hover:border-gray-700/80 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Teacher */}
                    <button
                      onClick={() => {
                        const t = teachers.find((t: any) => t.id === ci.teacher_id);
                        if (t) setSelectedTeacherDetail(t);
                      }}
                      className="flex items-center gap-3 text-right hover:opacity-80 transition-opacity"
                    >
                      <Avatar name={teacher?.full_name || 'مدرس'} src={teacher?.avatar_url} size="md" />
                      <div>
                        <h3 className="font-bold text-gray-100 text-base flex items-center gap-2">
                          <span>{teacher?.full_name || 'مدرس'}</span>
                          {teacher?.phone && (
                            <span className="text-xs text-gray-500 font-normal font-mono" dir="ltr">({teacher.phone})</span>
                          )}
                        </h3>
                        <p className="text-xs text-indigo-400 flex items-center gap-1.5 mt-0.5 font-mono">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(ci.date)} ({ci.date})
                        </p>
                      </div>
                    </button>

                    {/* Badges + Actions */}
                    <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
                      {ci.is_verified
                        ? <Badge variant="success" size="sm">✅ داخل السنتر {ci.check_in_distance_m !== null ? `(${ci.check_in_distance_m}م)` : ''}</Badge>
                        : <Badge variant="warning" size="sm">⚠️ خارج النطاق ({ci.check_in_distance_m ?? '—'}م)</Badge>
                      }
                      {ci.check_out_at
                        ? <Badge variant="default" size="sm">انصرف ✔️</Badge>
                        : <Badge variant="purple" size="sm">🟢 بالسنتر الآن</Badge>
                      }
                      {/* PDF Report button */}
                      <button
                        onClick={() => {
                          const t = teachers.find((x: any) => x.id === ci.teacher_id) || ci.profiles;
                          if (t) {
                            setPdfTeacher({ ...t, id: ci.teacher_id, full_name: ci.profiles?.full_name || t.full_name });
                            setPdfInitialMode('combined');
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-900/60 text-xs font-semibold flex items-center gap-1 transition-colors"
                        title="تحميل تقرير PDF لهذا المدرس"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>تقرير PDF</span>
                      </button>
                      {/* Edit & Delete buttons */}
                      <button
                        onClick={() => setEditRecord(ci)}
                        className="p-1.5 rounded-lg bg-gray-800 hover:bg-indigo-900/40 text-gray-400 hover:text-indigo-400 transition-colors"
                        title="تعديل الوقت"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteRecord(ci)}
                        className="p-1.5 rounded-lg bg-gray-800 hover:bg-red-900/40 text-gray-400 hover:text-red-400 transition-colors"
                        title="حذف هذا السجل"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Timings */}
                  <div className="mt-4 pt-3 border-t border-gray-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-gray-900/60 p-3 rounded-xl">
                    <div>
                      <span className="text-gray-400 block mb-0.5">⏱ وقت الحضور:</span>
                      <span className="font-mono text-emerald-400 font-bold text-sm">{formatTimeOnly(ci.check_in_at)}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">👋 وقت الانصراف:</span>
                      <span className="font-mono text-red-400 font-bold text-sm">{formatTimeOnly(ci.check_out_at)}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">⏳ إجمالي التواجد:</span>
                      <span className="font-mono text-amber-400 font-semibold text-sm">
                        {ci.check_out_at ? diffMinutes(ci.check_in_at, ci.check_out_at) : 'لا يزال بالسنتر'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">🗺️ الموقع:</span>
                      {ci.check_in_lat && ci.check_in_lng ? (
                        <a
                          href={`https://www.google.com/maps?q=${ci.check_in_lat},${ci.check_in_lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Google Maps
                        </a>
                      ) : <span className="text-gray-500">—</span>}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* ── Modals ── */}

        {/* Edit Time Modal */}
        {editRecord && (
          <EditCheckInModal
            record={editRecord}
            onClose={() => setEditRecord(null)}
            onSaved={() => {
              queryClient.invalidateQueries({ queryKey: ['monitoring-checkins'] });
              refetchCheckIns();
            }}
          />
        )}

        {/* Delete Single Record Confirm */}
        <ConfirmModal
          open={!!deleteRecord}
          onClose={() => setDeleteRecord(null)}
          onConfirm={handleDeleteSingle}
          title="حذف سجل الحضور"
          message={`هل تريد حذف سجل حضور "${deleteRecord?.profiles?.full_name}" بتاريخ ${deleteRecord?.date}؟`}
          confirmLabel="نعم، احذف السجل"
          confirmVariant="danger"
          loading={isDeletingRecord}
        />

        {/* Clear All Confirm */}
        <ConfirmModal
          open={clearConfirmOpen}
          onClose={() => setClearConfirmOpen(false)}
          onConfirm={handleClearAll}
          title="مسح جميع سجلات الحضور"
          message="هل أنت متأكد من مسح جميع سجلات حضور وغياب الطلاب والمدرسين؟ لا يمكن التراجع."
          confirmLabel="نعم، مسح الكل"
          confirmVariant="danger"
          loading={isClearing}
        />

        {/* Teacher Detail Drawer */}
        {selectedTeacherDetail && (
          <TeacherDetailDrawer
            teacher={selectedTeacherDetail}
            allCheckIns={checkIns}
            onClose={() => setSelectedTeacherDetail(null)}
            onOpenPdf={(t, m) => {
              setPdfTeacher(t);
              setPdfInitialMode(m);
            }}
          />
        )}

        {/* PDF Export Modal */}
        {pdfTeacher && (
          <TeacherReportModal
            isOpen={!!pdfTeacher}
            onClose={() => setPdfTeacher(null)}
            teacher={pdfTeacher}
            initialMode={pdfInitialMode}
          />
        )}
      </div>
    </AppShell>
  );
}
