import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, LogIn, LogOut, CheckCircle, AlertTriangle, Loader } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

import { getDistance, getRobustCurrentPosition } from '../../utils/geolocation';

export function TeacherCheckInCard() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [locating, setLocating] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  // Fetch center settings
  const { data: settings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('app_settings').select('*');
      const map: Record<string, string> = {};
      (data || []).forEach((row: any) => { map[row.key] = row.value; });
      return map;
    },
  });

  // Fetch today's record for this teacher
  const { data: todayRecord, refetch } = useQuery({
    queryKey: ['teacher-checkin-today', user?.id, today],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('teacher_attendance')
        .select('*')
        .eq('teacher_id', user.id)
        .eq('date', today)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const handleCheckIn = async () => {
    if (!user?.id) return;
    setLocating(true);
    try {
      const pos = await getRobustCurrentPosition();
      const { latitude: lat, longitude: lng } = pos.coords;

      const centerLat = parseFloat(settings?.center_lat || '0');
      const centerLng = parseFloat(settings?.center_lng || '0');
      const radius = parseInt(settings?.center_radius_m || '300');

      if (centerLat === 0 && centerLng === 0) {
        toast.error('لم يتم تحديد موقع المركز في الإعدادات بعد. يرجى إبلاغ الإدارة بتعيين موقع المركز.');
        return;
      }

      const distance = getDistance(lat, lng, centerLat, centerLng);

      // Strictly block registration if outside center radius
      if (distance > radius) {
        toast.error(
          `❌ لا يمكن تسجيل الحضور! أنت خارج نطاق السنتر بـ (${distance} متر).\nيجب التواجد داخل المركز (النطاق المسموح: ${radius}م) لتسجيل الحضور.`,
          { duration: 6000 }
        );
        return;
      }

      const payload = {
        teacher_id: user.id,
        date: today,
        check_in_at: new Date().toISOString(),
        check_in_lat: lat,
        check_in_lng: lng,
        check_in_distance_m: distance,
        is_verified: true,
      };

      if (todayRecord?.id) {
        await supabase.from('teacher_attendance').update(payload).eq('id', todayRecord.id);
      } else {
        await supabase.from('teacher_attendance').insert(payload);
      }

      queryClient.invalidateQueries({ queryKey: ['teacher-checkin-today'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-attendance-log'] });
      refetch();

      toast.success(`✅ تم تسجيل الحضور بنجاح! أنت داخل المركز (على بُعد ${distance}م)`);
    } catch (err: any) {
      if (err.code === 1) {
        toast.error('يجب السماح بالوصول للموقع لتسجيل الحضور');
      } else {
        toast.error('فشل تحديد الموقع: ' + (err.message || 'خطأ غير معروف'));
      }
    } finally {
      setLocating(false);
    }
  };

  const handleCheckOut = async () => {
    if (!user?.id || !todayRecord?.id) return;
    setLocating(true);
    try {
      const pos = await getRobustCurrentPosition();
      const { latitude: lat, longitude: lng } = pos.coords;

      const centerLat = parseFloat(settings?.center_lat || '0');
      const centerLng = parseFloat(settings?.center_lng || '0');
      const radius = parseInt(settings?.center_radius_m || '300');

      if (centerLat !== 0 && centerLng !== 0) {
        const distance = getDistance(lat, lng, centerLat, centerLng);
        // Strictly block check out if outside center radius
        if (distance > radius) {
          toast.error(
            `❌ لا يمكن تسجيل الانصراف! أنت خارج نطاق السنتر بـ (${distance} متر).\nيجب تسجيل الانصراف قبل مغادرة المركز.`,
            { duration: 6000 }
          );
          return;
        }

        await supabase.from('teacher_attendance').update({
          check_out_at: new Date().toISOString(),
          check_out_lat: lat,
          check_out_lng: lng,
          check_out_distance_m: distance,
        }).eq('id', todayRecord.id);
      } else {
        await supabase.from('teacher_attendance').update({
          check_out_at: new Date().toISOString(),
          check_out_lat: lat,
          check_out_lng: lng,
          check_out_distance_m: 0,
        }).eq('id', todayRecord.id);
      }

      queryClient.invalidateQueries({ queryKey: ['teacher-checkin-today'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-attendance-log'] });
      refetch();
      toast.success('👋 تم تسجيل الانصراف بنجاح!');
    } catch (err: any) {
      toast.error('فشل تحديد الموقع: ' + (err.message || 'خطأ غير معروف'));
    } finally {
      setLocating(false);
    }
  };

  const formatTime = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  };

  const hasCheckedIn = !!todayRecord?.check_in_at;
  const hasCheckedOut = !!todayRecord?.check_out_at;
  const isVerified = todayRecord?.is_verified;

  return (
    <Card className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-800">
      <div className="flex items-center gap-2 mb-4">
        <MapPin className="h-5 w-5 text-indigo-400" />
        <h3 className="font-bold text-gray-100">حضور وانصراف المركز</h3>
        {hasCheckedIn && (
          <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${isVerified ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
            {isVerified ? '✅ موقع موثّق' : '⚠️ موقع بعيد'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/50">
          <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
            <LogIn className="h-3.5 w-3.5 text-emerald-400" /> حضور
          </p>
          <p className={`text-lg font-bold font-mono ${hasCheckedIn ? 'text-emerald-400' : 'text-gray-600'}`}>
            {formatTime(todayRecord?.check_in_at)}
          </p>
          {todayRecord?.check_in_distance_m !== undefined && todayRecord?.check_in_distance_m !== null && (
            <p className="text-xs text-gray-500 mt-0.5">{todayRecord.check_in_distance_m}م من المركز</p>
          )}
        </div>
        <div className="bg-gray-800/50 rounded-xl p-3 border border-gray-700/50">
          <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
            <LogOut className="h-3.5 w-3.5 text-red-400" /> انصراف
          </p>
          <p className={`text-lg font-bold font-mono ${hasCheckedOut ? 'text-red-400' : 'text-gray-600'}`}>
            {formatTime(todayRecord?.check_out_at)}
          </p>
          {todayRecord?.check_out_distance_m !== undefined && todayRecord?.check_out_distance_m !== null && (
            <p className="text-xs text-gray-500 mt-0.5">{todayRecord.check_out_distance_m}م من المركز</p>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        {!hasCheckedIn ? (
          <Button
            className="flex-1"
            leftIcon={locating ? <Loader className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            onClick={handleCheckIn}
            disabled={locating}
          >
            {locating ? 'جاري تحديد موقعك...' : 'تسجيل الحضور'}
          </Button>
        ) : !hasCheckedOut ? (
          <Button
            className="flex-1"
            variant="secondary"
            leftIcon={locating ? <Loader className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            onClick={handleCheckOut}
            disabled={locating}
          >
            {locating ? 'جاري تحديد موقعك...' : 'تسجيل الانصراف'}
          </Button>
        ) : (
          <div className="flex-1 flex items-center justify-center gap-2 text-emerald-400 text-sm font-medium">
            <CheckCircle className="h-4 w-4" />
            تم تسجيل الحضور والانصراف اليوم ✅
          </div>
        )}
      </div>
    </Card>
  );
}
