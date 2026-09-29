import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  Users, Calendar, Clock, MapPin, ExternalLink, BookOpen, 
  FileText, CheckCircle, AlertTriangle, Search, Filter, ShieldCheck, ChevronDown, ChevronUp, Sparkles
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader, StatCard } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import { getRobustCurrentPosition, parseCoordinates } from '../../utils/geolocation';
import toast from 'react-hot-toast';

function formatTimeOnly(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function diffMinutes(start: string | null, end: string | null): string {
  if (!start || !end) return '—';
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return '⚠️ مشبوه';
  return `${diff} دقيقة`;
}

export default function TeacherMonitoringPage() {
  const queryClient = useQueryClient();
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [expandedReports, setExpandedReports] = useState<Record<string, boolean>>({});

  // Center GPS Settings state
  const [savingLocation, setSavingLocation] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [radiusInput, setRadiusInput] = useState('300');

  // Fetch app settings (Center GPS coords & radius)
  const { data: appSettings = {}, refetch: refetchSettings } = useQuery({
    queryKey: ['admin-app-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('app_settings').select('*');
      const map: Record<string, string> = {};
      (data || []).forEach((row: any) => { map[row.key] = row.value; });
      return map;
    },
  });

  const handleSetCurrentCenterLocation = async () => {
    setSavingLocation(true);
    try {
      const pos = await getRobustCurrentPosition();
      const lat = pos.coords.latitude.toString();
      const lng = pos.coords.longitude.toString();
      const radius = radiusInput || '300';

      await supabase.from('app_settings').upsert([
        { key: 'center_lat', value: lat },
        { key: 'center_lng', value: lng },
        { key: 'center_radius_m', value: radius },
      ]);

      await refetchSettings();
      queryClient.invalidateQueries({ queryKey: ['admin-app-settings'] });
      queryClient.invalidateQueries({ queryKey: ['app-settings'] });
      toast.success(`✅ تم تعيين موقع المركز (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}) بنطاق ${radius}م`);
    } catch (err: any) {
      toast.error(err.message || 'فشل تحديد الموقع');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleSaveManualCoords = async () => {
    if (!manualInput.trim()) {
      toast.error('أدخل الإحداثيات أو رابط Google Maps أولاً');
      return;
    }
    const coords = parseCoordinates(manualInput);
    if (!coords) {
      toast.error('تعذر استخراج الإحداثيات. مثال صحيح: 30.0444, 31.2357');
      return;
    }

    setSavingLocation(true);
    try {
      const lat = coords.lat.toString();
      const lng = coords.lng.toString();
      const radius = radiusInput || '300';

      await supabase.from('app_settings').upsert([
        { key: 'center_lat', value: lat },
        { key: 'center_lng', value: lng },
        { key: 'center_radius_m', value: radius },
      ]);

      await refetchSettings();
      queryClient.invalidateQueries({ queryKey: ['admin-app-settings'] });
      queryClient.invalidateQueries({ queryKey: ['app-settings'] });
      toast.success(`✅ تم تعيين موقع المركز (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}) بنطاق ${radius}م`);
      setManualInput('');
    } catch (err: any) {
      toast.error(err.message || 'فشل حفظ موقع المركز');
    } finally {
      setSavingLocation(false);
    }
  };

  // 1. Fetch all teachers for the filter
  const { data: teachers = [] } = useQuery({
    queryKey: ['admin-teachers-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone')
        .eq('role', 'teacher')
        .order('full_name');
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // 2. Fetch center GPS check-ins
  const { data: checkIns = [], isLoading: checkInsLoading } = useQuery({
    queryKey: ['monitoring-checkins', selectedTeacherId, selectedDate],
    queryFn: async () => {
      let query = supabase
        .from('teacher_attendance')
        .select('*, profiles(full_name, phone, avatar_url)')
        .order('date', { ascending: false })
        .order('check_in_at', { ascending: false });

      if (selectedTeacherId) query = query.eq('teacher_id', selectedTeacherId);
      if (selectedDate) query = query.eq('date', selectedDate);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // 3. Fetch lecture attendance sessions (with notes & timestamps)
  const { data: sessions = [], isLoading: sessionsLoading } = useQuery({
    queryKey: ['monitoring-sessions', selectedTeacherId, selectedDate],
    queryFn: async () => {
      let query = supabase
        .from('attendance_sessions')
        .select(`
          id, session_date, opened_at, saved_at, notes, teacher_id,
          groups(id, name, subjects(name)),
          profiles(full_name, phone, avatar_url),
          attendance_records(id, status)
        `)
        .order('session_date', { ascending: false })
        .order('opened_at', { ascending: false });

      if (selectedTeacherId) query = query.eq('teacher_id', selectedTeacherId);
      if (selectedDate) query = query.eq('session_date', selectedDate);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as any[];
    },
  });

  // Combine data by teacher + date
  // A unique key is `${teacher_id}_${date}`
  const combinedMap: Record<string, {
    teacherId: string;
    teacherName: string;
    teacherPhone: string;
    teacherAvatar?: string;
    date: string;
    checkIn?: any;
    sessions: any[];
  }> = {};

  // Process GPS check-ins
  checkIns.forEach((ci) => {
    const key = `${ci.teacher_id}_${ci.date}`;
    if (!combinedMap[key]) {
      combinedMap[key] = {
        teacherId: ci.teacher_id,
        teacherName: ci.profiles?.full_name || 'مدرس',
        teacherPhone: ci.profiles?.phone || '',
        teacherAvatar: ci.profiles?.avatar_url,
        date: ci.date,
        checkIn: ci,
        sessions: [],
      };
    } else {
      combinedMap[key].checkIn = ci;
    }
  });

  // Process lecture sessions
  sessions.forEach((sess) => {
    const key = `${sess.teacher_id}_${sess.session_date}`;
    if (!combinedMap[key]) {
      combinedMap[key] = {
        teacherId: sess.teacher_id,
        teacherName: sess.profiles?.full_name || 'مدرس',
        teacherPhone: sess.profiles?.phone || '',
        teacherAvatar: sess.profiles?.avatar_url,
        date: sess.session_date,
        sessions: [sess],
      };
    } else {
      combinedMap[key].sessions.push(sess);
    }
  });

  const reportItems = Object.values(combinedMap).sort((a, b) => b.date.localeCompare(a.date));

  // Quick Stats
  const totalReportsCount = sessions.filter((s) => !!s.notes).length;
  const verifiedGpsCount = checkIns.filter((c) => c.is_verified).length;
  const totalLecturesCount = sessions.length;

  const toggleExpand = (id: string) => {
    setExpandedReports((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isLoading = checkInsLoading || sessionsLoading;

  return (
    <AppShell title="متابعة وتقارير المدرسين">
      <div className="space-y-6 page-enter">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-indigo-400" />
              <span>متابعة وتقارير المدرسين</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              سجل كامل بأيام حضور وانصراف المدرسين بالمركز، المحاضرات المنفذة، وما تم شرحه في كل حصة.
            </p>
          </div>
        </div>

        {/* Center GPS Setup Card */}
        <Card className={`p-4 border ${
          appSettings.center_lat && appSettings.center_lat !== '0'
            ? 'bg-gray-900 border-gray-800'
            : 'bg-amber-950/20 border-amber-500/40 shadow-lg shadow-amber-950/20'
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-gray-100 text-sm">إعداد وتعيين موقع السنتر (GPS)</h3>
                {appSettings.center_lat && appSettings.center_lat !== '0' ? (
                  <Badge variant="success" size="sm">موقع السنتر محدد ومفعّل</Badge>
                ) : (
                  <Badge variant="warning" size="sm">غير محدد بعد ⚠️</Badge>
                )}
              </div>
              <p className="text-xs text-gray-400">
                {appSettings.center_lat && appSettings.center_lat !== '0' ? (
                  <>
                    موقع السنتر الحالي: <span className="font-mono text-emerald-400 font-semibold">{parseFloat(appSettings.center_lat).toFixed(5)}, {parseFloat(appSettings.center_lng).toFixed(5)}</span> — النطاق المسموح للمدرسين: <span className="font-mono text-amber-400 font-semibold">{appSettings.center_radius_m || 300} متر</span>
                  </>
                ) : (
                  <span className="text-amber-400 font-medium">
                    ⚠️ لم يتم تحديد موقع السنتر بعد! لهذا تظهر للمدرسين رسالة "لم يتم تحديد الموقع من الإدارة". حدد موقعه الآن بالأسفل ليتمكنوا من تسجيل الحضور.
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-24">
                <input
                  type="number"
                  value={radiusInput}
                  onChange={(e) => setRadiusInput(e.target.value)}
                  placeholder="300"
                  className="w-full bg-gray-800 text-xs px-2.5 py-1.5 rounded-lg border border-gray-700 text-gray-100 focus:outline-none font-mono"
                  title="النطاق المسموح بالمتر"
                />
              </div>
              <Button
                size="sm"
                loading={savingLocation}
                leftIcon={<MapPin className="h-4 w-4" />}
                onClick={handleSetCurrentCenterLocation}
              >
                استخدام موقعي الحالي
              </Button>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-gray-800 flex flex-col sm:flex-row items-center gap-2.5">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="أو الصق إحداثيات السنتر من خرائط جوجل (مثال: 30.0444, 31.2357) أو رابط الموقع..."
              className="flex-1 w-full bg-gray-800 text-xs px-3 py-2 rounded-lg border border-gray-700 text-gray-100 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
            />
            <Button
              size="sm"
              variant="secondary"
              loading={savingLocation}
              onClick={handleSaveManualCoords}
              className="w-full sm:w-auto text-xs shrink-0"
            >
              حفظ الإحداثيات يدوياً
            </Button>
          </div>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="المدرسين المسجلين"
            value={teachers.length}
            icon={<Users className="h-6 w-6" />}
            color="indigo"
          />
          <StatCard
            label="حضور GPS موثّق"
            value={verifiedGpsCount}
            icon={<MapPin className="h-6 w-6" />}
            color="emerald"
          />
          <StatCard
            label="المحاضرات المنفذة"
            value={totalLecturesCount}
            icon={<BookOpen className="h-6 w-6" />}
            color="violet"
          />
          <StatCard
            label="تقارير شرح المحاضرات"
            value={totalReportsCount}
            icon={<FileText className="h-6 w-6" />}
            color="orange"
          />
        </div>

        {/* Filters */}
        <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-64">
            <Select
              label="تصفية حسب المدرس"
              options={[
                { value: '', label: 'كل المدرسين' },
                ...teachers.map((t) => ({ value: t.id, label: t.full_name }))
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

          <div className="flex items-center gap-2 mt-auto pt-2 sm:pt-0">
            {selectedDate && (
              <button
                onClick={() => setSelectedDate('')}
                className="text-xs text-indigo-400 hover:underline"
              >
                عرض كل التواريخ
              </button>
            )}
            {selectedTeacherId && (
              <button
                onClick={() => setSelectedTeacherId('')}
                className="text-xs text-indigo-400 hover:underline"
              >
                عرض كل المدرسين
              </button>
            )}
          </div>
        </div>

        {/* Main Content: Reports Feed */}
        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : reportItems.length === 0 ? (
          <Card className="text-center py-16 text-gray-500">
            <FileText className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لا توجد سجلات مطابقة للبحث</p>
            <p className="text-xs text-gray-500 mt-1">تأكد من اختيار تاريخ أو مدرس لديه نشاط مسجل.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {reportItems.map((item) => {
              const checkIn = item.checkIn;
              const sessionsList = item.sessions;
              const hasLectures = sessionsList.length > 0;

              return (
                <Card key={`${item.teacherId}_${item.date}`} className="border-gray-800 hover:border-gray-700/80 transition-all space-y-4">
                  {/* Item Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-800 gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={item.teacherName} src={item.teacherAvatar} size="md" />
                      <div>
                        <h3 className="font-bold text-gray-100 text-base flex items-center gap-2">
                          <span>{item.teacherName}</span>
                          {item.teacherPhone && (
                            <span className="text-xs text-gray-500 font-normal font-mono" dir="ltr">
                              ({item.teacherPhone})
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-indigo-400 flex items-center gap-1.5 mt-0.5">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{formatDate(item.date)} ({item.date})</span>
                        </p>
                      </div>
                    </div>

                    {/* GPS status badge */}
                    <div>
                      {checkIn ? (
                        checkIn.is_verified ? (
                          <Badge variant="success" size="sm">✅ داخل المركز ({checkIn.check_in_distance_m ?? 0}م)</Badge>
                        ) : (
                          <Badge variant="warning" size="sm">⚠️ بعيد عن المركز ({checkIn.check_in_distance_m ?? '—'}م)</Badge>
                        )
                      ) : (
                        <Badge variant="default" size="sm">لم يسجل حضور بالمركز (GPS)</Badge>
                      )}
                    </div>
                  </div>

                  {/* GPS Attendance Info Section */}
                  {checkIn && (
                    <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-gray-400 block mb-0.5">⏱ وقت الحضور بالمركز:</span>
                        <span className="font-mono text-emerald-400 font-bold text-sm">
                          {formatTimeOnly(checkIn.check_in_at)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">👋 وقت الانصراف:</span>
                        <span className="font-mono text-red-400 font-bold text-sm">
                          {formatTimeOnly(checkIn.check_out_at)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">📍 بُعد الحضور:</span>
                        <span className="font-mono text-gray-300">
                          {checkIn.check_in_distance_m !== null ? `${checkIn.check_in_distance_m} متر` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">🗺️ الموقع على الخريطة:</span>
                        {checkIn.check_in_lat && checkIn.check_in_lng ? (
                          <a
                            href={`https://www.google.com/maps?q=${checkIn.check_in_lat},${checkIn.check_in_lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>عرض على Google Maps</span>
                          </a>
                        ) : '—'}
                      </div>
                    </div>
                  )}

                  {/* Lectures and Explanation Notes Section */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-300 mb-2.5 flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-indigo-400" />
                      <span>المحاضرات المنفذة وتقارير الشرح ({sessionsList.length}):</span>
                    </h4>

                    {!hasLectures ? (
                      <p className="text-xs text-gray-500 italic bg-gray-900/40 p-3 rounded-lg border border-gray-800">
                        لم يقم المدرس بتسجيل أي محاضرة في هذا اليوم بعد.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {sessionsList.map((sess: any) => {
                          const duration = diffMinutes(sess.opened_at, sess.saved_at);
                          const isSuspicious = sess.saved_at && sess.opened_at &&
                            new Date(sess.saved_at).getTime() - new Date(sess.opened_at).getTime() < 60000;

                          const records = sess.attendance_records || [];
                          const presentCount = records.filter((r: any) => r.status === 'present').length;
                          const absentCount = records.filter((r: any) => r.status === 'absent').length;

                          return (
                            <div
                              key={sess.id}
                              className="bg-gray-900 p-3.5 rounded-xl border border-gray-800 space-y-3"
                            >
                              {/* Lecture Header Line */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <Badge variant="purple" size="sm">
                                    {sess.groups?.name || 'مجموعة'}
                                  </Badge>
                                  {sess.groups?.subjects?.name && (
                                    <span className="text-gray-400">({sess.groups.subjects.name})</span>
                                  )}
                                  {isSuspicious && (
                                    <span className="flex items-center gap-1 text-red-400 font-bold text-[11px] bg-red-500/10 px-2 py-0.5 rounded">
                                      <AlertTriangle className="h-3.5 w-3.5" /> تسجيل سريع مشبوه
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-3 text-gray-400 font-mono text-[11px]">
                                  <span>⏱ فتح الكشف: <b className="text-emerald-400">{formatTimeOnly(sess.opened_at)}</b></span>
                                  <span>💾 الحفظ: <b className="text-indigo-400">{formatTimeOnly(sess.saved_at)}</b></span>
                                  <span>⏳ المدة: <b className="text-amber-400">{duration}</b></span>
                                </div>
                              </div>

                              {/* Attendance tally */}
                              <div className="flex items-center gap-4 text-xs text-gray-400 pt-1 border-t border-gray-800/60">
                                <span>إجمالي الحضور: <b className="text-emerald-400">{presentCount}</b> طالب</span>
                                <span>الغياب: <b className="text-red-400">{absentCount}</b> طالب</span>
                              </div>

                              {/* What was explained (Lecture Notes) */}
                              <div className="bg-gray-950/90 rounded-lg p-3 border border-gray-800">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                                    <FileText className="h-3.5 w-3.5 text-indigo-400" />
                                    <span>ما تم شرحه في المحاضرة:</span>
                                  </span>
                                  {!sess.notes && (
                                    <span className="text-[11px] text-amber-400/90 font-medium">
                                      ⚠️ لم يكتب تقرير بعد
                                    </span>
                                  )}
                                </div>

                                {sess.notes ? (
                                  <p className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed font-sans bg-gray-900/50 p-2.5 rounded border border-gray-800/80">
                                    {sess.notes}
                                  </p>
                                ) : (
                                  <p className="text-xs text-gray-500 italic">
                                    لم يقم المدرس بكتابة ملخص الشرح لهذه المحاضرة عند حفظ الكشف.
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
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
