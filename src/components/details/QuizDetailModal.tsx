import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Brain, Clock } from 'lucide-react';
import type { Quiz } from '../../types';

interface QuizDetailModalProps {
  open: boolean;
  onClose: () => void;
  quiz: Quiz | null;
}

export function QuizDetailModal({ open, onClose, quiz }: QuizDetailModalProps) {
  if (!quiz) return null;

  const totalPoints = quiz.questions?.reduce((acc, q) => acc + (q.points || 1), 0) || 0;

  return (
    <Modal open={open} onClose={onClose} title="Quiz & Examination Details" size="lg">
      <div className="space-y-6">
        {/* Banner Header */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/80 to-indigo-950/80 border border-purple-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="purple">{quiz.groups?.name || 'Group'}</Badge>
              <Badge variant={quiz.is_published ? 'success' : 'warning'}>
                {quiz.is_published ? 'Published' : 'Draft'}
              </Badge>
            </div>
            <h2 className="text-2xl font-bold text-gray-100 mt-2">{quiz.title}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{quiz.description || 'Online timed quiz assessment'}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-gray-900/80 border border-gray-800 text-center">
              <p className="text-xl font-bold text-indigo-400">{quiz.time_limit || 15}m</p>
              <p className="text-xs text-gray-500">Duration</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-900/80 border border-gray-800 text-center">
              <p className="text-xl font-bold text-purple-400">{totalPoints}</p>
              <p className="text-xs text-gray-500">Max Points</p>
            </div>
          </div>
        </div>

        {/* Questions Preview */}
        {quiz.questions && quiz.questions.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
              <Brain className="h-4 w-4 text-purple-400" />
              Quiz Questions ({quiz.questions.length})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {quiz.questions.map((q, idx) => (
                <div key={q.id || idx} className="p-3 bg-gray-900 rounded-xl border border-gray-800 text-xs">
                  <span className="font-bold text-indigo-400">Q{idx + 1}: </span>
                  <span className="text-gray-200">{q.question_text}</span>
                  <span className="text-gray-500 ml-2">({q.points || 1} pt)</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
