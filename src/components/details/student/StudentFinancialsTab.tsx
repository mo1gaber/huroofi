import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase';
import { DollarSign, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { Badge } from '../../ui/Badge';

export function StudentFinancialsTab({ studentId }: { studentId: string }) {
  const { data: payments = [], isLoading, isError, error } = useQuery({
    queryKey: ['student-payments', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('student_id', studentId)
        .order('due_date', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  if (isLoading) return <div className="p-8 text-center text-gray-500">جاري التحميل...</div>;
  if (isError) return <div className="p-4 bg-red-500/10 text-red-500 text-center rounded-xl">خطأ: {(error as any)?.message}</div>;

  const total = payments.reduce((sum: number, p: any) => sum + Number(p.amount), 0);
  const paid = payments.filter((p: any) => p.status === 'paid').reduce((sum: number, p: any) => sum + Number(p.amount), 0);
  const pending = payments.filter((p: any) => p.status !== 'paid').reduce((sum: number, p: any) => sum + Number(p.amount), 0);

  const statusConfig: any = {
    paid:    { label: 'مدفوع', variant: 'success', icon: CheckCircle },
    unpaid:  { label: 'غير مدفوع', variant: 'warning', icon: Clock },
    overdue: { label: 'متأخر', variant: 'danger', icon: AlertCircle },
  };

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'إجمالي الرسوم', value: `${total} ج.م`, color: 'text-gray-100' },
          { label: 'تم سداده', value: `${paid} ج.م`, color: 'text-emerald-400' },
          { label: 'متبقي', value: `${pending} ج.م`, color: pending > 0 ? 'text-red-400' : 'text-emerald-400' },
        ].map((s) => (
          <div key={s.label} className="bg-gray-950 border border-gray-800 rounded-xl p-4 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Payments List */}
      {payments.length === 0 ? (
        <div className="p-8 text-center text-gray-500">لا توجد سجلات مدفوعات بعد</div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {payments.map((payment: any) => {
            const cfg = statusConfig[payment.status] || statusConfig['unpaid'];
            const Icon = cfg.icon;
            return (
              <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-950 border border-gray-800 rounded-xl hover:border-gray-700 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-gray-800 flex items-center justify-center">
                    <DollarSign className="h-5 w-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-200">{payment.title}</p>
                    <p className="text-xs text-gray-500">
                      تاريخ الاستحقاق: {new Date(payment.due_date).toLocaleDateString('ar-EG')}
                      {payment.payment_date && ` • تم الدفع: ${new Date(payment.payment_date).toLocaleDateString('ar-EG')}`}
                    </p>
                    <p className="text-xs text-gray-600">رقم الإيصال: {payment.receipt_no}</p>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <p className="font-bold text-gray-100">{Number(payment.amount).toLocaleString()} ج.م</p>
                  <Badge variant={cfg.variant} size="sm">{cfg.label}</Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
