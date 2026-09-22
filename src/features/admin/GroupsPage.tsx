import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Users, Trash2, Eye } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { GroupDetailModal } from '../../components/details/GroupDetailModal';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import type { Group, Class, Subject, Profile } from '../../types';

export default function GroupsPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null);
  const [selectedDetailGroup, setSelectedDetailGroup] = useState<Group | null>(null);

  const [name, setName] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [academicYear, setAcademicYear] = useState('2025');

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['admin-groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('*, classes(name), subjects(name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const { data: classes = [] } = useQuery({
    queryKey: ['classes-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('classes').select('id, name');
      if (error) throw error;
      return (data as Class[]) || [];
    },
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('subjects').select('id, name');
      if (error) throw error;
      return (data as Subject[]) || [];
    },
  });

  const { data: teachers = [] } = useQuery({
    queryKey: ['teachers-select'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name').eq('role', 'teacher');
      if (error) throw error;
      return (data as Profile[]) || [];
    },
  });

  const safeClasses = classes ?? [];
  const safeSubjects = subjects ?? [];
  const safeTeachers = teachers ?? [];
  const safeGroups = groups ?? [];

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from('groups').insert([
        { name, class_id: classId || null, subject_id: subjectId || null, academic_year: academicYear },
      ]).select().single();
      if (error) throw error;

      if (teacherId && data) {
        await supabase.from('group_teachers').insert([
          { group_id: data.id, teacher_id: teacherId }
        ]);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      toast.success('Group created successfully');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to create group');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('groups').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      toast.success('Group deleted');
      setDeletingGroup(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete group');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setName('');
    setClassId('');
    setSubjectId('');
    setTeacherId('');
  };

  return (
    <AppShell title="Groups Management">
      <div className="space-y-6 page-enter">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Study Groups & Sections</h1>
            <p className="text-sm text-gray-500">Organize students into class sections and assign subjects.</p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            Create Group
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeGroups.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No groups created yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeGroups.map((group) => (
              <Card
                key={group.id}
                hover
                className="cursor-pointer flex flex-col justify-between"
                onClick={() => setSelectedDetailGroup(group)}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="purple" size="sm">{group.classes?.name || 'Class'}</Badge>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => setSelectedDetailGroup(group)} className="p-1 text-gray-400 hover:text-indigo-400 rounded">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeletingGroup(group)} className="p-1 text-gray-400 hover:text-red-400 rounded">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-bold text-lg text-gray-100 mt-2">{group.name}</h3>
                  <p className="text-xs text-gray-400 mt-1">Subject: {group.subjects?.name || 'General'}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-indigo-400" />
                    Enrolled Roster
                  </span>
                  <span>Year {group.academic_year}</span>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal: Create Group */}
        <Modal
          open={isOpen}
          onClose={closeModal}
          title="Create New Group"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Save Group</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Group Name" placeholder="e.g. MSA — Beginner Group A (صف ألف)" value={name} onChange={(e) => setName(e.target.value)} />
            <Select
              label="Class Level"
              options={safeClasses.map((c) => ({ value: c.id, label: c.name }))}
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              placeholder="Select class..."
            />
            <Select
              label="Subject"
              options={safeSubjects.map((s) => ({ value: s.id, label: s.name }))}
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              placeholder="Select subject..."
            />
            <Select
              label="Assign Primary Teacher"
              options={safeTeachers.map((t) => ({ value: t.id, label: t.full_name }))}
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              placeholder="Select instructor..."
            />
            <Input label="Academic Year" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
          </div>
        </Modal>

        {/* Modal: Group Detail View */}
        <GroupDetailModal
          open={!!selectedDetailGroup}
          onClose={() => setSelectedDetailGroup(null)}
          group={selectedDetailGroup}
        />

        {/* Modal: Confirm Delete */}
        <ConfirmModal
          open={!!deletingGroup}
          onClose={() => setDeletingGroup(null)}
          onConfirm={() => deletingGroup && deleteMutation.mutate(deletingGroup.id)}
          title="Delete Group"
          message="Are you sure you want to delete this group?"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
