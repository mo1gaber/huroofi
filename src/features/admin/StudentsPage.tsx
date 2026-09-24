import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus, Mail, Phone, Trash2, Eye } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Table, Tr, Td } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/Spinner';
import { StudentDetailModal } from '../../components/details/StudentDetailModal';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { Profile } from '../../types';

export default function StudentsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<Profile | null>(null);
  const [selectedDetailStudent, setSelectedDetailStudent] = useState<Profile | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('password123');

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['admin-students'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as Profile[]) || [];
    },
  });

  const createStudentMutation = useMutation({
    mutationFn: async () => {
      if (!fullName.trim() || !email.trim() || !password.trim()) {
        throw new Error('الاسم والإيميل وكلمة السر مطلوبين.');
      }

      const cleanEmail = email.trim().toLowerCase();

      // 1. Save admin session BEFORE creating new user (signUp replaces session)
      const { data: { session: adminSession } } = await supabase.auth.getSession();

      // 2. Create the new student auth account
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: password.trim(),
        options: {
          data: {
            full_name: fullName.trim(),
            role: 'student',
            phone: phone.trim() || null,
          },
        },
      });

      // 3. Restore admin session immediately so admin stays logged in
      if (adminSession) {
        await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        });
      }

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes('rate limit')) {
          throw new Error('تجاوزت حد الإضافة. انتظر دقيقة وحاول تاني.');
        }
        if (signUpError.message.toLowerCase().includes('already registered')) {
          throw new Error('الإيميل ده موجود بالفعل.');
        }
        throw new Error(signUpError.message);
      }

      if (authData.user) {
        await supabase.from('profiles').upsert({
          id: authData.user.id,
          email: cleanEmail,
          full_name: fullName.trim(),
          role: 'student',
          phone: phone.trim() || null,
          is_active: true,
          plain_password: password.trim(),
        }, { onConflict: 'id' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('تم إنشاء حساب الطالب بنجاح! ✅');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل إنشاء الحساب');
    },
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('Student deleted');
      setDeletingStudent(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to delete student');
    },
  });

  const closeModal = () => {
    setIsAddModalOpen(false);
    setFullName('');
    setEmail('');
    setPhone('');
  };

  const filteredStudents = students.filter(
    (s) =>
      s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.phone && s.phone.includes(searchTerm))
  );

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const bulkImportMutation = useMutation({
    mutationFn: async () => {
      const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) throw new Error('Please enter at least one line of student data.');

      const newStudents = lines.map((line) => {
        const parts = line.split(',').map((p) => p.trim());
        const fullName = parts[0] || 'Student';
        const email = (parts[1] || `${fullName.toLowerCase().replace(/\s+/g, '')}@bayan.edu`).toLowerCase();
        const phone = parts[2] || null;
        return {
          id: crypto.randomUUID(),
          email,
          full_name: fullName,
          role: 'student',
          phone,
          is_active: true,
        };
      });

      const { error } = await supabase.from('profiles').insert(newStudents);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('Bulk students imported successfully!');
      setIsBulkModalOpen(false);
      setBulkText('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to bulk import students');
    },
  });

  return (
    <AppShell title="Students Management">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Students</h1>
            <p className="text-sm text-gray-500">Manage student profiles, performance, and details.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => setIsBulkModalOpen(true)}
            >
              Bulk Import
            </Button>
            <Button
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              Add Student
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-gray-500" />}
            />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : (
          <Table
            headers={['Student', 'Contact', 'Status', 'Joined Date', 'Actions']}
            isEmpty={filteredStudents.length === 0}
            emptyMessage="No students found matching your criteria."
          >
            {filteredStudents.map((student) => (
              <Tr key={student.id} className="cursor-pointer hover:bg-gray-800/60" onClick={() => setSelectedDetailStudent(student)}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar name={student.full_name} src={student.avatar_url} size="md" />
                    <div>
                      <p className="font-medium text-gray-100">{student.full_name}</p>
                      <p className="text-xs text-gray-500">ID: {student.id.slice(0, 8)}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <div className="text-sm">
                    <p className="text-gray-300 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-gray-500" />
                      {student.email}
                    </p>
                    {student.phone && (
                      <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                        <Phone className="h-3.5 w-3.5 text-gray-500" />
                        {student.phone}
                      </p>
                    )}
                  </div>
                </Td>
                <Td>
                  <Badge variant={student.is_active ? 'success' : 'danger'} dot>
                    {student.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </Td>
                <Td className="text-gray-400">{formatDate(student.created_at)}</Td>
                <Td>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setSelectedDetailStudent(student)}
                      className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                      title="View Student Profile Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeletingStudent(student)}
                      className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Delete Student"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Td>
              </Tr>
            ))}
          </Table>
        )}

        {/* Modal: Add Student */}
        <Modal
          open={isAddModalOpen}
          onClose={closeModal}
          title="Add New Student"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createStudentMutation.isPending} onClick={() => createStudentMutation.mutate()}>
                Create Student Account
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Full Name" placeholder="e.g. Wei Chen (陈威)" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Email Address" type="email" placeholder="wei.chen@student.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Phone Number" placeholder="+86 138-0001-0101" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input label="Default Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </Modal>

        {/* Modal: Bulk Import Students */}
        <Modal
          open={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          title="Bulk Import Student Accounts"
          footer={
            <>
              <Button variant="secondary" onClick={() => setIsBulkModalOpen(false)}>Cancel</Button>
              <Button loading={bulkImportMutation.isPending} onClick={() => bulkImportMutation.mutate()}>
                Import Accounts
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-gray-400">
              Paste student records below (1 per line). Format: <code className="text-indigo-400">Full Name, Email, Phone</code>
            </p>
            <textarea
              className="w-full h-40 p-3 bg-gray-900 border border-gray-800 rounded-xl text-sm font-mono text-gray-200 focus:border-indigo-500 focus:outline-none"
              placeholder={`Wei Chen, wei.chen@student.com, +86 138-0001-0101\nLi Na, li.na@student.com, +86 139-0002-0202\nZhang Wei, zhang.wei@student.com, +86 137-0003-0303`}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
            />
          </div>
        </Modal>

        {/* Modal: Student Detail View */}
        <StudentDetailModal
          open={!!selectedDetailStudent}
          onClose={() => setSelectedDetailStudent(null)}
          student={selectedDetailStudent}
        />

        {/* Modal: Confirm Delete */}
        <ConfirmModal
          open={!!deletingStudent}
          onClose={() => setDeletingStudent(null)}
          onConfirm={() => deletingStudent && deleteStudentMutation.mutate(deletingStudent.id)}
          title="Delete Student Account"
          message={`Are you sure you want to delete ${deletingStudent?.full_name}? This action cannot be undone.`}
          loading={deleteStudentMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
