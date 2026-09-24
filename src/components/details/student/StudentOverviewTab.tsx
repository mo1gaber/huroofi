import { QRCodeSVG } from 'qrcode.react';
import { Avatar } from '../../ui/Avatar';
import { Badge } from '../../ui/Badge';
import { User, Mail, Phone, Calendar } from 'lucide-react';
import { formatDate } from '../../../utils';
import type { Profile } from '../../../types';

export function StudentOverviewTab({ student }: { student: Profile }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* Basic Info Card */}
      <div className="md:col-span-2 space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-gray-950 border border-gray-800">
          <Avatar name={student.full_name} src={student.avatar_url} size="xl" />
          <div className="flex-1 text-center sm:text-right min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-gray-100">{student.full_name}</h2>
              <Badge variant={student.is_active ? 'success' : 'danger'} size="sm">
                {student.is_active ? 'طالب نشط' : 'غير نشط'}
              </Badge>
            </div>
            <p className="text-sm text-gray-400 mt-1" dir="ltr">{student.email}</p>
          </div>
        </div>

        <div className="bg-gray-950 rounded-xl border border-gray-800 p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase text-red-500 tracking-wider">تفاصيل الحساب</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-gray-400 flex items-center gap-2"><User className="h-4 w-4"/> الاسم بالكامل</span>
              <span className="text-gray-100 font-medium">{student.full_name}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-gray-400 flex items-center gap-2"><Mail className="h-4 w-4"/> الإيميل</span>
              <span className="text-indigo-400 font-mono text-xs font-medium" dir="ltr">{student.email}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-gray-400 flex items-center gap-2"><span className="text-base">🔑</span> كلمة السر</span>
              <span className="text-amber-400 font-mono text-xs font-medium" dir="ltr">
                {(student as any).plain_password || '—'}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-gray-400 flex items-center gap-2"><Phone className="h-4 w-4"/> رقم الهاتف</span>
              <span className="text-gray-100 font-medium" dir="ltr">{student.phone || 'غير مسجل'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-800">
              <span className="text-gray-400 flex items-center gap-2"><Calendar className="h-4 w-4"/> تاريخ التسجيل</span>
              <span className="text-gray-100 font-medium">{formatDate(student.created_at)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-400">الدور</span>
              <Badge variant="purple" size="sm">طالب</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Card */}
      <div className="md:col-span-1">
        <div className="bg-gray-950 rounded-xl border border-gray-800 p-6 flex flex-col items-center justify-center h-full space-y-4">
          <div className="text-center">
            <h3 className="text-lg font-bold text-gray-100">بطاقة الحضور</h3>
            <p className="text-xs text-gray-400 mt-1">امسح الكود لتسجيل الحضور</p>
          </div>
          
          <div className="bg-white p-4 rounded-xl shadow-lg border-4 border-red-600/20">
            <QRCodeSVG 
              value={student.id} 
              size={180} 
              level="H"
              includeMargin={false}
            />
          </div>
          
          <p className="text-[10px] text-gray-500 font-mono tracking-wider">{student.id}</p>
        </div>
      </div>

    </div>
  );
}
