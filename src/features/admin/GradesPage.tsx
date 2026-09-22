import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Table, Tr, Td } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { getGradeColor } from '../../utils';
import toast from 'react-hot-toast';
import type { Grade, Group, Profile, GradeType } from '../../types';

export default function GradesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingGrade, setDeletingGrade] = useState<Grade | null>(null);

  const [studentId, setStudentId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [gradeType, setGradeType] = useState<GradeType>('midterm');
  const [title, setTitle] = useState('');
  const [score, setScore] = useState('');
  const [maxScore, setMaxScore] = useState('100');

  const { data: grades = [], isLoading } = useQuery({
    queryKey: ['admin-grades'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('grades')
        .select('*, profiles(full_name, avatar_url), groups(name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ['students-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name').eq('role', 'student');
      if (error) throw error;
      return (data as Profile[]) || [];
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

  const safeStudents = students ?? [];
  const safeGroups = groups ?? [];
  const safeGrades = grades ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('grades').insert([
        {
          student_id: studentId,
          group_id: groupId,
          teacher_id: user?.id,
          grade_type: gradeType,
          title,
          score: parseFloat(score) || 0,
          max_score: parseFloat(maxScore) || 100,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-grades'] });
      toast.success('Grade published successfully');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to publish grade');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('grades').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-grades'] });
      toast.success('Grade entry deleted');
      setDeletingGrade(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete grade');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setStudentId('');
    setGroupId('');
    setTitle('');
    setScore('');
  };

  return (
    <AppShell title="Grades & Evaluation">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Gradebook & Academic Performance</h1>
            <p className="text-sm text-gray-500">Record midterm, final, assignment, and quiz scores for students.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Record Grade
          </Button>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : (
          <Table
            headers={['Student', 'Group', 'Evaluation Title', 'Grade Type', 'Score', 'Actions']}
            isEmpty={safeGrades.length === 0}
            emptyMessage="No grade records entered yet."
          >
            {safeGrades.map((grd) => {
              const pct = (grd.score / grd.max_score) * 100;
              return (
                <Tr key={grd.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={grd.profiles?.full_name || 'Student'} src={grd.profiles?.avatar_url} size="sm" />
                      <span className="font-medium text-gray-100">{grd.profiles?.full_name}</span>
                    </div>
                  </Td>
                  <Td className="text-gray-300">{grd.groups?.name || 'Group'}</Td>
                  <Td className="font-medium text-gray-200">{grd.title}</Td>
                  <Td>
                    <Badge variant="purple" size="sm" className="capitalize">
                      {grd.grade_type}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${getGradeColor(pct)}`}>
                        {grd.score} / {grd.max_score}
                      </span>
                      <span className="text-xs text-gray-500">({pct.toFixed(0)}%)</span>
                    </div>
                  </Td>
                  <Td>
                    <button onClick={() => setDeletingGrade(grd)} className="p-1.5 text-gray-400 hover:text-red-400 rounded-lg">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Td>
                </Tr>
              );
            })}
          </Table>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Record Grade / Assessment Score"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Publish Grade</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Select
              label="Student"
              options={safeStudents.map((s) => ({ value: s.id, label: s.full_name }))}
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Select student..."
            />
            <Select
              label="Group Section"
              options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Select group..."
            />
            <Select
              label="Grade Category"
              options={[
                { value: 'midterm', label: 'Midterm Exam' },
                { value: 'final', label: 'Final Exam' },
                { value: 'quiz', label: 'Quiz / Test' },
                { value: 'assignment', label: 'Homework / Assignment' },
                { value: 'participation', label: 'Class Participation' },
                { value: 'other', label: 'Other' },
              ]}
              value={gradeType}
              onChange={(e) => setGradeType(e.target.value as GradeType)}
            />
            <Input label="Assessment Title" placeholder="e.g. MSA Midterm — Vocabulary & Grammar" value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Achieved Score" type="number" placeholder="88" value={score} onChange={(e) => setScore(e.target.value)} />
              <Input label="Max Score" type="number" placeholder="100" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
            </div>
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingGrade}
          onClose={() => setDeletingGrade(null)}
          onConfirm={() => deletingGrade && deleteMutation.mutate(deletingGrade.id)}
          title="Delete Grade"
          message="Are you sure you want to remove this grade record?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
