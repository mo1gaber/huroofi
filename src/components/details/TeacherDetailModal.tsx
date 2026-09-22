import { Modal } from '../ui/Modal';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Phone, Calendar } from 'lucide-react';
import { formatDate } from '../../utils';
import type { Profile } from '../../types';

interface TeacherDetailModalProps {
  open: boolean;
  onClose: () => void;
  teacher: Profile | null;
}

export function TeacherDetailModal({ open, onClose, teacher }: TeacherDetailModalProps) {
  if (!teacher) return null;

  return (
    <Modal open={open} onClose={onClose} title="Teacher Profile & Portfolio" size="lg">
      <div className="space-y-6">
        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-gray-900 border border-gray-800">
          <Avatar name={teacher.full_name} src={teacher.avatar_url} size="xl" />
          <div className="flex-1 text-center sm:text-left min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-gray-100">{teacher.full_name}</h2>
              <Badge variant="purple" size="sm">Faculty Teacher</Badge>
            </div>
            <p className="text-sm text-gray-400 mt-1">{teacher.email}</p>
            <div className="flex items-center justify-center sm:justify-start gap-4 mt-2 text-xs text-gray-500 flex-wrap">
              {teacher.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-indigo-400" />
                  {teacher.phone}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                Joined: {formatDate(teacher.created_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Overview */}
        <Card padding="sm" className="space-y-3">
          <h3 className="text-xs font-semibold uppercase text-indigo-400 tracking-wider">Contact & Staff Info</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-1 border-b border-gray-800">
              <span className="text-gray-400">Full Name</span>
              <span className="text-gray-100 font-medium">{teacher.full_name}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-800">
              <span className="text-gray-400">Email</span>
              <span className="text-gray-100 font-medium">{teacher.email}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-800">
              <span className="text-gray-400">Phone</span>
              <span className="text-gray-100 font-medium">{teacher.phone || 'N/A'}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-gray-400">Staff Status</span>
              <Badge variant="success" size="sm">Active Faculty</Badge>
            </div>
          </div>
        </Card>
      </div>
    </Modal>
  );
}
