import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { BookMarked, FileText } from 'lucide-react';
import type { Subject } from '../../types';

interface SubjectDetailModalProps {
  open: boolean;
  onClose: () => void;
  subject: Subject | null;
}

export function SubjectDetailModal({ open, onClose, subject }: SubjectDetailModalProps) {
  if (!subject) return null;

  return (
    <Modal open={open} onClose={onClose} title="Subject Curriculum & Details" size="lg">
      <div className="space-y-6">
        {/* Header Header */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/80 to-indigo-950/80 border border-purple-500/30 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="purple">{subject.code || 'SUB-101'}</Badge>
              <Badge variant="info">Active Curriculum</Badge>
            </div>
            <h2 className="text-2xl font-bold text-gray-100 mt-2">{subject.name}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{subject.description || 'Comprehensive academic course curriculum'}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <BookMarked className="h-8 w-8" />
          </div>
        </div>

        {/* Content */}
        <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
          <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-400" /> Course Description & Learning Objectives
          </h3>
          <p className="text-sm text-gray-300 leading-relaxed">
            {subject.description || 'This course covers core fundamental principles, practical exercises, and comprehensive assessments.'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
