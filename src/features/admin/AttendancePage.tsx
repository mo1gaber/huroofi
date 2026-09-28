import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, ClipboardList, CheckCircle, XCircle, Clock, QrCode, ShieldCheck, AlertTriangle, MapPin, ExternalLink, Settings, Navigation } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Spinner';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import { getRobustCurrentPosition, parseCoordinates } from '../../utils/geolocation';
import toast from 'react-hot-toast';
import type { Group, AttendanceStatus } from '../../types';

type AdminTab = 'records' | 'teacher_log' | 'teacher_checkin';

function formatDateTime(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function diffMinutes(start: string | null, end: string | null): string {
  if (!start || !end) return '—';
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (diff < 0) return '⚠️ مشبوه';
  return `${diff} دقيقة`;
}

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('records');

  const { data: groups = [] } = useQuery({
    queryKey: ['groups-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('groups').select('id, name');
      if (error) throw error;
      return (data as Group[]) || [];
    },
  });

  const safeGroups = groups ?? [];

  // Student attendance records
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

  // Teacher activity log (opened_at / saved_at)
  const { data: teacherLog = [], isLoading: logLoading } = useQuery({
    queryKey: ['teacher-activity-log', selectedDate, selectedGroup],
    queryFn: async () => {
      let query = supabase
        .from('attendance_sessions')
        .select('id, session_date, opened_at, saved_at, groups(name), profiles(full_name)')
        .eq('session_date', selectedDate)
        .order('opened_at', { ascending: false });
      if (selectedGroup) query = query.eq('group_id', selectedGroup);
      const { data, error } = await query;
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  // Center Settings query
  const { data: appSettings, refetch: refetchSettings } = useQuery({
    queryKey: ['admin-app-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('app_settings').select('*');
      const map: Record<string, string> = {};
      (data || []).forEach((row: any) => { map[row.key] = row.value; });
      return map;
    },
  });

  // Teacher GPS Check-in log query
  const { data: teacherAttendanceList = [], isLoading: checkInLoading } = useQuery({
    queryKey: ['admin-teacher-attendance', selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teacher_attendance')
        .select('*, profiles(full_name, phone)')
        .eq('date', selectedDate)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const [savingLocation, setSavingLocation] = useState(false);
  const [radiusInput, setRadiusInput] = useState('300');
  const [manualInput, setManualInput] = useState('');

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
      toast.success(`✅ تم تعيين موقع المركز بنجاح (${lat.slice(0, 7)}, ${lng.slice(0, 7)}) بنطاق ${radius}م`);
    } catch (err: any) {
      toast.error(err.message || 'تعذر الحصول على الموقع');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleSaveManualCoords = async () => {
    if (!manualInput.trim()) {
      toast.error('أدخل الإحداثيات أو رابط خرائط جوجل أولاً');
      return;
    }
    const coords = parseCoordinates(manualInput);
    if (!coords) {
      toast.error('صيغة غير صحيحة. اكتب إحداثيات مثل 30.0444, 31.2357 أو الصق رابط Google Maps');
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
      toast.success(`✅ تم حفظ موقع المركز (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}) بنطاق ${radius}م`);
      setManualInput('');
    } catch (err: any) {
      toast.error(err.message || 'فشل حفظ موقع المركز');
    } finally {
      setSavingLocation(false);
    }
  };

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
            <p className="text-sm text-gray-500">راقب حضور الطلاب وتتبّع نشاط المدرسين.</p>
          </div>
          <Button
            leftIcon={<QrCode className="h-4 w-4" />}
            onClick={() => {
              if (!selectedGroup) { toast.error('اختر مجموعة أولاً قبل مسح الباركود'); return; }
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

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-800">
          <button
            onClick={() => setActiveTab('records')}
            className={`flex items-center gap-2 pb-3 px-4 border-b-2 transition-all text-sm font-medium ${
              activeTab === 'records' ? 'border-red-600 text-red-400' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <ClipboardList className="h-4 w-4" /> حضور الطلاب
          </button>
          <button
            onClick={() => setActiveTab('teacher_log')}
            className={`flex items-center gap-2 pb-3 px-4 border-b-2 transition-all text-sm font-medium ${
              activeTab === 'teacher_log' ? 'border-red-600 text-red-400' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <ShieldCheck className="h-4 w-4" /> مراقبة المحاضرات
          </button>
          <button
            onClick={() => setActiveTab('teacher_checkin')}
            className={`flex items-center gap-2 pb-3 px-4 border-b-2 transition-all text-sm font-medium ${
              activeTab === 'teacher_checkin' ? 'border-red-600 text-red-400' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <MapPin className="h-4 w-4" /> حضور وانصراف المركز (GPS)
          </button>
        </div>

        {/* Tab: Student Records */}
        {activeTab === 'records' && (
          <>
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
                        className={`p-2 rounded-lg transition-colors ${record.status === 'present' ? 'bg-emerald-500/20 text-emerald-400' : 'text-gray-500 hover:text-gray-300'}`}
                        title="حاضر"
                      ><CheckCircle className="h-5 w-5" /></button>
                      <button
                        onClick={() => updateMutation.mutate({ id: record.id, status: 'late' })}
                        className={`p-2 rounded-lg transition-colors ${record.status === 'late' ? 'bg-amber-500/20 text-amber-400' : 'text-gray-500 hover:text-gray-300'}`}
                        title="متأخر"
                      ><Clock className="h-5 w-5" /></button>
                      <button
                        onClick={() => updateMutation.mutate({ id: record.id, status: 'absent' })}
                        className={`p-2 rounded-lg transition-colors ${record.status === 'absent' ? 'bg-red-500/20 text-red-400' : 'text-gray-500 hover:text-gray-300'}`}
                        title="غائب"
                      ><XCircle className="h-5 w-5" /></button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        {/* Tab: Teacher Activity Log */}
        {activeTab === 'teacher_log' && (
          <Card>
            <CardHeader
              title="سجل نشاط المدرسين"
              icon={<ShieldCheck className="h-5 w-5 text-amber-400" />}
              subtitle="متى فتح المدرس الكشف ومتى حفظه"
            />
            {logLoading ? (
              <TableSkeleton rows={4} cols={5} />
            ) : teacherLog.length === 0 ? (
              <p className="text-gray-500 text-center py-8 text-sm">لا توجد سجلات لهذا اليوم.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800 text-xs text-gray-400 uppercase">
                      <th className="text-right py-2 px-3">المدرس</th>
                      <th className="text-right py-2 px-3">المجموعة</th>
                      <th className="text-right py-2 px-3 text-emerald-400">⏱ فتح الكشف</th>
                      <th className="text-right py-2 px-3 text-indigo-400">💾 حفظ الكشف</th>
                      <th className="text-right py-2 px-3 text-amber-400">⏳ المدة</th>
                      <th className="text-right py-2 px-3">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {teacherLog.map((log: any) => {
                      const duration = diffMinutes(log.opened_at, log.saved_at);
                      const isSuspicious = log.saved_at && log.opened_at &&
                        new Date(log.saved_at).getTime() - new Date(log.opened_at).getTime() < 60000; // less than 1 min
                      return (
                        <tr key={log.id} className={`hover:bg-gray-800/40 transition-colors ${isSuspicious ? 'bg-red-500/5' : ''}`}>
                          <td className="py-3 px-3 font-medium text-gray-100">{log.profiles?.full_name || '—'}</td>
                          <td className="py-3 px-3 text-gray-300">{log.groups?.name || '—'}</td>
                          <td className="py-3 px-3 font-mono text-emerald-400">{formatDateTime(log.opened_at)}</td>
                          <td className="py-3 px-3 font-mono text-indigo-400">{formatDateTime(log.saved_at)}</td>
                          <td className="py-3 px-3 font-mono text-amber-400">{duration}</td>
                          <td className="py-3 px-3">
                            {!log.saved_at ? (
                              <Badge variant="warning" size="sm">لم يحفظ</Badge>
                            ) : isSuspicious ? (
                              <span className="flex items-center gap-1 text-red-400 text-xs font-bold">
                                <AlertTriangle className="h-3.5 w-3.5" /> مشبوه
                              </span>
                            ) : (
                              <Badge variant="success" size="sm">✓ سليم</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* Tab: Teacher GPS Center Attendance */}
        {activeTab === 'teacher_checkin' && (
          <div className="space-y-6">
            {/* Center GPS Settings Card */}
            <Card className="bg-gradient-to-r from-gray-900 via-gray-900 to-indigo-950/30 border-indigo-500/20 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-gray-100 flex items-center gap-2">
                    <Navigation className="h-5 w-5 text-indigo-400" />
                    إعدادات موقع المركز الجغرافي
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    {appSettings?.center_lat && appSettings?.center_lat !== '0' ? (
                      <>
                        موقع المركز الحالي: <span className="font-mono text-emerald-400">{parseFloat(appSettings.center_lat).toFixed(5)}, {parseFloat(appSettings.center_lng).toFixed(5)}</span> — النطاق المسموح: <span className="font-mono text-amber-400">{appSettings.center_radius_m || 300} متر</span>
                      </>
                    ) : (
                      <span className="text-amber-400 font-medium">⚠️ لم يتم تحديد موقع المركز بعد! حدد موقعه الحالي أو الصق إحداثياته بالأسفل.</span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-28">
                    <label className="text-[10px] text-gray-400 block mb-1">النطاق (بالمتر)</label>
                    <input
                      type="number"
                      value={radiusInput}
                      onChange={(e) => setRadiusInput(e.target.value)}
                      placeholder="300"
                      className="w-full bg-gray-800 text-xs px-2.5 py-1.5 rounded-lg border border-gray-700 text-gray-100 focus:outline-none"
                    />
                  </div>
                  <div className="pt-4">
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
              </div>

              {/* Manual Coordinate / Google Maps link input */}
              <div className="pt-3 border-t border-gray-800/80 flex flex-col sm:flex-row items-center gap-3">
                <div className="flex-1 w-full">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="أو الصق رابط Google Maps للمركز أو الإحداثيات (مثال: 30.0444, 31.2357)..."
                    className="w-full bg-gray-800/80 text-xs px-3 py-2 rounded-lg border border-gray-700 text-gray-100 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={savingLocation}
                  onClick={handleSaveManualCoords}
                  className="w-full sm:w-auto text-xs"
                >
                  حفظ الإحداثيات يدويًا
                </Button>
              </div>
            </Card>

            {/* Attendance Table */}
            <Card>
              <CardHeader
                title="سجل حضور وانصراف المدرسين بالمركز"
                icon={<MapPin className="h-5 w-5 text-emerald-400" />}
                subtitle={`سجلات الحضور ليوم ${selectedDate}`}
              />

              {checkInLoading ? (
                <TableSkeleton rows={4} cols={5} />
              ) : teacherAttendanceList.length === 0 ? (
                <p className="text-gray-500 text-center py-8 text-sm">لا توجد سجلات حضور للمدرسين في هذا اليوم.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 text-xs text-gray-400 uppercase">
                        <th className="text-right py-2 px-3">المدرس</th>
                        <th className="text-right py-2 px-3 text-emerald-400">⏱ وقت الحضور</th>
                        <th className="text-right py-2 px-3">المسافة (حضور)</th>
                        <th className="text-right py-2 px-3 text-red-400">👋 وقت الانصراف</th>
                        <th className="text-right py-2 px-3">المسافة (انصراف)</th>
                        <th className="text-right py-2 px-3">حالة التوثيق</th>
                        <th className="text-right py-2 px-3">الخريطة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {teacherAttendanceList.map((item: any) => {
                        return (
                          <tr key={item.id} className="hover:bg-gray-800/40 transition-colors">
                            <td className="py-3 px-3 font-medium text-gray-100">
                              {item.profiles?.full_name || '—'}
                              {item.profiles?.phone && (
                                <span className="block text-xs text-gray-500 font-mono">{item.profiles.phone}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-emerald-400">{formatDateTime(item.check_in_at)}</td>
                            <td className="py-3 px-3 font-mono text-xs text-gray-300">
                              {item.check_in_distance_m !== null && item.check_in_distance_m !== undefined ? (
                                <span className={item.check_in_distance_m <= (parseInt(appSettings?.center_radius_m || '300')) ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                                  {item.check_in_distance_m}م
                                </span>
                              ) : '—'}
                            </td>
                            <td className="py-3 px-3 font-mono text-red-400">{formatDateTime(item.check_out_at)}</td>
                            <td className="py-3 px-3 font-mono text-xs text-gray-300">
                              {item.check_out_distance_m !== null && item.check_out_distance_m !== undefined ? (
                                <span className={item.check_out_distance_m <= (parseInt(appSettings?.center_radius_m || '300')) ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                                  {item.check_out_distance_m}م
                                </span>
                              ) : '—'}
                            </td>
                            <td className="py-3 px-3">
                              {item.is_verified ? (
                                <Badge variant="success" size="sm">✅ داخل المركز</Badge>
                              ) : (
                                <Badge variant="warning" size="sm">⚠️ بعيد عن المركز</Badge>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              {item.check_in_lat && item.check_in_lng ? (
                                <a
                                  href={`https://www.google.com/maps?q=${item.check_in_lat},${item.check_in_lng}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                                  title="فتح موقع التسجيل على خرائط جوجل"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>الخريطة</span>
                                </a>
                              ) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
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
