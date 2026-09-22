import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Brain, Clock, Trash2, Eye } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Textarea, Select } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { QuizDetailModal } from '../../components/details/QuizDetailModal';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import type { Quiz, Group, QuestionType } from '../../types';

interface TempQuestion {
  question_text: string;
  question_type: QuestionType;
  options: { id: string; text: string }[];
  correct_answer: string;
  points: number;
}

export default function QuizzesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingQuiz, setDeletingQuiz] = useState<Quiz | null>(null);
  const [selectedDetailQuiz, setSelectedDetailQuiz] = useState<Quiz | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [groupId, setGroupId] = useState('');
  const [timeLimit, setTimeLimit] = useState('15');
  const [isPublished] = useState(true);

  const [questions, setQuestions] = useState<TempQuestion[]>([]);
  const [qText, setQText] = useState('');
  const [qType, setQType] = useState<QuestionType>('multiple_choice');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOpt, setCorrectOpt] = useState('a');
  const [points, setPoints] = useState('1');

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: ['admin-quizzes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quizzes')
        .select('*, groups(name), questions(count)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['groups-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('groups').select('id, name');
      if (error) throw error;
      return (data as Group[]) || [];
    },
  });

  const safeGroups = groups ?? [];
  const safeQuizzes = quizzes ?? [];

  const addQuestion = () => {
    if (!qText.trim()) return toast.error('Question text is required');
    let optionsList = [];
    if (qType === 'multiple_choice') {
      optionsList = [
        { id: 'a', text: optA },
        { id: 'b', text: optB },
        { id: 'c', text: optC },
        { id: 'd', text: optD },
      ];
    } else {
      optionsList = [
        { id: 'true', text: 'True' },
        { id: 'false', text: 'False' },
      ];
    }

    setQuestions((prev) => [
      ...prev,
      {
        question_text: qText,
        question_type: qType,
        options: optionsList,
        correct_answer: correctOpt,
        points: parseFloat(points) || 1,
      },
    ]);

    setQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
  };

  const createQuizMutation = useMutation({
    mutationFn: async () => {
      if (questions.length === 0) throw new Error('Add at least one question');

      const { data: quizData, error: quizError } = await supabase
        .from('quizzes')
        .insert([
          {
            title,
            description,
            group_id: groupId,
            created_by: user?.id,
            time_limit: parseInt(timeLimit),
            is_published: isPublished,
          },
        ])
        .select()
        .single();
      if (quizError) throw quizError;

      const questionRows = questions.map((q, idx) => ({
        quiz_id: quizData.id,
        question_text: q.question_text,
        question_type: q.question_type,
        options: q.options,
        correct_answer: q.correct_answer,
        points: q.points,
        order_index: idx,
      }));

      const { error: qError } = await supabase.from('questions').insert(questionRows);
      if (qError) throw qError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-quizzes'] });
      toast.success('Quiz created successfully!');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create quiz');
    },
  });

  const deleteQuizMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('quizzes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-quizzes'] });
      toast.success('Quiz deleted');
      setDeletingQuiz(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete quiz');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setTitle('');
    setDescription('');
    setGroupId('');
    setQuestions([]);
  };

  return (
    <AppShell title="Quizzes & Examinations">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Quizzes & Online Tests</h1>
            <p className="text-sm text-gray-500">Build interactive quizzes, MCQs, and automated grading tests.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Create Quiz
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeQuizzes.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No quizzes created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeQuizzes.map((qz) => (
              <Card
                key={qz.id}
                hover
                className="cursor-pointer flex flex-col justify-between"
                onClick={() => setSelectedDetailQuiz(qz)}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="purple" size="sm">{qz.groups?.name || 'Group'}</Badge>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => setSelectedDetailQuiz(qz)} className="p-1 text-gray-400 hover:text-indigo-400 rounded">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeletingQuiz(qz)} className="p-1 text-gray-400 hover:text-red-400 rounded">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <CardHeader title={qz.title} subtitle={qz.description || ''} icon={<Brain className="h-5 w-5" />} />
                </div>
                <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-indigo-400" />
                    {qz.time_limit ? `${qz.time_limit} Mins` : 'Untimed'}
                  </span>
                  <span>Published Test</span>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal: Create Quiz Builder */}
        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Create New Interactive Quiz"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createQuizMutation.isPending} onClick={() => createQuizMutation.mutate()}>
                Publish Quiz ({questions.length} Qs)
              </Button>
            </>
          }
        >
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            <Input label="Quiz Title" placeholder="e.g. اختبار المفردات الأساسية (Basic Vocab Quiz)" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea label="Instructions / Syllabus" placeholder="Brief quiz instructions..." value={description} onChange={(e) => setDescription(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Target Group"
                options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                placeholder="Select group..."
              />
              <Input label="Time Limit (Minutes)" type="number" value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} />
            </div>

            {/* Questions List */}
            <div className="border-t border-gray-800 pt-4 space-y-3">
              <h4 className="font-semibold text-sm text-gray-200">Added Questions ({questions.length})</h4>
              {questions.map((q, idx) => (
                <div key={idx} className="p-3 bg-gray-900 rounded-lg border border-gray-800 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-indigo-400">Q{idx + 1}: </span>
                    <span className="text-gray-200">{q.question_text}</span>
                    <span className="text-gray-500 ml-2">({q.points} pt)</span>
                  </div>
                  <button onClick={() => setQuestions(questions.filter((_, i) => i !== idx))} className="text-red-400 hover:underline">
                    Remove
                  </button>
                </div>
              ))}

              {/* Add New Question Subform */}
              <div className="p-4 bg-gray-900/60 rounded-xl border border-gray-800 space-y-3 mt-2">
                <h5 className="text-xs font-bold text-gray-300 uppercase">Add Question</h5>
                <Input placeholder="Enter question prompt..." value={qText} onChange={(e) => setQText(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    label="Type"
                    options={[
                      { value: 'multiple_choice', label: 'Multiple Choice' },
                      { value: 'true_false', label: 'True / False' },
                    ]}
                    value={qType}
                    onChange={(e) => setQType(e.target.value as QuestionType)}
                  />
                  <Input label="Points" type="number" value={points} onChange={(e) => setPoints(e.target.value)} />
                </div>

                {qType === 'multiple_choice' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} />
                    <Input placeholder="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} />
                    <Input placeholder="Option C" value={optC} onChange={(e) => setOptC(e.target.value)} />
                    <Input placeholder="Option D" value={optD} onChange={(e) => setOptD(e.target.value)} />
                  </div>
                )}

                <Select
                  label="Correct Answer"
                  options={
                    qType === 'multiple_choice'
                      ? [
                          { value: 'a', label: 'Option A' },
                          { value: 'b', label: 'Option B' },
                          { value: 'c', label: 'Option C' },
                          { value: 'd', label: 'Option D' },
                        ]
                      : [
                          { value: 'true', label: 'True (صح)' },
                          { value: 'false', label: 'False (خطأ)' },
                        ]
                  }
                  value={correctOpt}
                  onChange={(e) => setCorrectOpt(e.target.value)}
                />

                <Button type="button" variant="secondary" size="sm" onClick={addQuestion} className="w-full">
                  + Add Question To Quiz
                </Button>
              </div>
            </div>
          </div>
        </Modal>

        {/* Modal: Quiz Detail View */}
        <QuizDetailModal
          open={!!selectedDetailQuiz}
          onClose={() => setSelectedDetailQuiz(null)}
          quiz={selectedDetailQuiz}
        />

        {/* Modal: Confirm Delete */}
        <ConfirmModal
          open={!!deletingQuiz}
          onClose={() => setDeletingQuiz(null)}
          onConfirm={() => deletingQuiz && deleteQuizMutation.mutate(deletingQuiz.id)}
          title="Delete Quiz"
          message="Are you sure you want to delete this quiz?"
          loading={deleteQuizMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
