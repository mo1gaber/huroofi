import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Users, UserCheck, Clock, TrendingUp } from 'lucide-react';
import type { Group } from '../../types';
import { GroupStudentsTab } from './GroupStudentsTab';
import { GroupTeachersTab } from './GroupTeachersTab';

interface GroupDetailModalProps {
  open: boolean;
  onClose: () => void;
  group: Group | null;
}

export function GroupDetailModal({ open, onClose, group }: GroupDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'students' | 'teachers' | 'schedule' | 'performance'>('students');

  if (!group) return null;

  return (
    <Modal open={open} onClose={onClose} title="Group Overview & Details" size="lg">
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/80 to-purple-950/80 border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="purple">{group.classes?.name || 'Class'}</Badge>
              <Badge variant="info">Year {group.academic_year || '2025'}</Badge>
            </div>
            <h2 className="text-2xl font-bold text-gray-100 mt-2">{group.name}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Subject: {group.subjects?.name || 'General'}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-gray-900/80 border border-gray-800 text-center">
              <p className="text-xl font-bold text-amber-400 font-mono">{group.session_price ?? 100} ج</p>
              <p className="text-xs text-gray-500">سعر الحصة</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-900/80 border border-gray-800 text-center">
              <p className="text-xl font-bold text-indigo-400">Active</p>
              <p className="text-xs text-gray-500">Group Status</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-800 text-sm font-medium gap-2">
          {[
            { id: 'students', label: 'Enrolled Roster', icon: Users },
            { id: 'teachers', label: 'Assigned Faculty', icon: UserCheck },
            { id: 'schedule', label: 'Timetable', icon: Clock },
            { id: 'performance', label: 'Metrics', icon: TrendingUp },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 pb-3 px-3 border-b-2 transition-all ${
                activeTab === id
                  ? 'border-indigo-500 text-indigo-400 font-semibold'
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 text-sm text-gray-300">
          {activeTab === 'students' ? (
            <GroupStudentsTab groupId={group.id} />
          ) : activeTab === 'teachers' ? (
            <GroupTeachersTab groupId={group.id} />
          ) : (
            <div>
              <p className="font-semibold text-gray-100 mb-1">Coming Soon</p>
              <p className="text-xs text-gray-400">
                This section is under development.
              </p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
