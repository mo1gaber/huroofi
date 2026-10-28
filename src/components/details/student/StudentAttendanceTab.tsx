import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase';
import { CheckCircle, XCircle, Clock, TrendingUp } from 'lucide-react';

export function StudentAttendanceTab({ studentId }: { studentId: string }) {
  const { data: records = [], isLoading, isError, error } = useQuery({
    queryKey: ['student-attendance', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('id, status, created_at, attendance_sessions(id, saved_at, groups(name))')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).filter((r: any) => Boolean(r.attendance_sessions?.saved_at));
    }
  });

  if (isLoading) return <div className="p-8 text-center text-gray-500">جاري التحميل...</div>;
  if (isError) return <div className="p-4 bg-red-500/10 text-red-500 text-center rounded-xl">خطأ: {(error as any)?.message}</div>;

  const total = records.length;
  const present = records.filter((r: any) => r.status === 'present').length;
  const absent = records.filter((r: any) => r.status === 'absent').length;
  const late = records.filter((r: any) => r.status === 'late').length;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;

  const statusConfig = {
    present: { icon: CheckCircle, label: 'حاضر', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
    absent:  { icon: XCircle,    label: 'غائب',  color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/30' },
    late:    { icon: Clock,      label: 'متأخر', color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30' },
  };

  return (
    <div className="space-y-5">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'نسبة الحضور', value: `${rate}%`, color: rate >= 75 ? 'text-emerald-400' : 'text-red-400' },
          { label: 'حاضر', value: present, color: 'text-emerald-400' },
          { label: 'غائب', value: absent, color: 'text-red-400' },
          { label: 'متأخر', value: late, color: 'text-amber-400' },
        ].map((stat) => (
          <div key={stat.label} className="bg-gray-950 border border-gray-800 rounded-xl p-4 text-center">
            <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Attendance percentage bar */}
      {total > 0 && (
        <div className="bg-gray-950 border border-gray-800 rounded-xl p-4">
          <div className="flex justify-between text-xs text-gray-400 mb-2">
            <span className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> تقدم الحضور</span>
            <span>{rate}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${rate >= 75 ? 'bg-emerald-500' : rate >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
              style={{ width: `${rate}%` }}
            />
          </div>
        </div>
      )}

      {/* Records List */}
      {records.length === 0 ? (
        <div className="p-8 text-center text-gray-500">لا توجد سجلات حضور بعد</div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {records.map((record: any) => {
            const cfg = statusConfig[record.status as keyof typeof statusConfig];
            const Icon = cfg.icon;
            return (
              <div key={record.id} className={`flex items-center justify-between p-3 rounded-xl border ${cfg.bg}`}>
                <div className="flex items-center gap-3">
                  <Icon className={`h-5 w-5 ${cfg.color}`} />
                  <div>
                    <p className="text-sm font-medium text-gray-200">
                      {record.attendance_sessions?.groups?.name || 'مجموعة غير محددة'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(record.created_at).toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-bold ${cfg.color}`}>{cfg.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
