import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { User, Users, Clock, DollarSign, BookOpen } from 'lucide-react';
import type { Profile } from '../../types';

import { StudentOverviewTab } from './student/StudentOverviewTab';
import { StudentGroupsTab } from './student/StudentGroupsTab';
import { StudentAttendanceTab } from './student/StudentAttendanceTab';
import { StudentFinancialsTab } from './student/StudentFinancialsTab';
import { StudentAcademicsTab } from './student/StudentAcademicsTab';

interface StudentDetailModalProps {
  open: boolean;
  onClose: () => void;
  student: Profile | null;
}

export function StudentDetailModal({ open, onClose, student }: StudentDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'groups' | 'attendance' | 'financials' | 'academics'>('overview');

  if (!student) return null;

  return (
    <Modal open={open} onClose={onClose} title={`الملف الشخصي: ${student.full_name}`} size="xl">
      <div className="space-y-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-800 text-sm font-medium gap-2 overflow-x-auto pb-2 custom-scrollbar">
          {[
            { id: 'overview', label: 'البيانات والباركود', icon: User },
            { id: 'groups', label: 'المجموعات', icon: Users },
            { id: 'attendance', label: 'الحضور والغياب', icon: Clock },
            { id: 'financials', label: 'المدفوعات', icon: DollarSign },
            { id: 'academics', label: 'الاختبارات والواجبات', icon: BookOpen },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 pb-3 px-3 border-b-2 transition-all whitespace-nowrap ${
                activeTab === id
                  ? 'border-red-600 text-red-500 font-bold'
                  : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-4 min-h-[400px]">
          {activeTab === 'overview' && <StudentOverviewTab student={student} />}
          {activeTab === 'groups' && <StudentGroupsTab studentId={student.id} />}
          {activeTab === 'attendance' && <StudentAttendanceTab studentId={student.id} />}
          {activeTab === 'financials' && <StudentFinancialsTab studentId={student.id} />}
          {activeTab === 'academics' && <StudentAcademicsTab studentId={student.id} />}
        </div>
      </div>
    </Modal>
  );
}
