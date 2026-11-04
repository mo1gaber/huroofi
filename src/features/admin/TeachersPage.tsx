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
import { TeacherDetailModal } from '../../components/details/TeacherDetailModal';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { Profile } from '../../types';
import { useAuthStore } from '../../store/authStore';

export default function TeachersPage() {
  const queryClient = useQueryClient();
  const { setIsCreatingUser } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingTeacher, setDeletingTeacher] = useState<Profile | null>(null);
  const [selectedDetailTeacher, setSelectedDetailTeacher] = useState<Profile | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('password123');

  const { data: teachers = [], isLoading } = useQuery({
    queryKey: ['admin-teachers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'teacher')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as Profile[]) || [];
    },
  });

  const createTeacherMutation = useMutation({
    mutationFn: async () => {
      if (!fullName.trim() || !email.trim() || !password.trim()) {
        throw new Error('الاسم والإيميل وكلمة السر مطلوبين.');
      }

      const cleanEmail = email.trim().toLowerCase();

      // 1. Save admin session BEFORE creating new user
      const { data: { session: adminSession } } = await supabase.auth.getSession();

      // 2. Set flag to prevent AuthProvider from switching to the new user
      setIsCreatingUser(true);

      try {
        // 3. Create the new teacher auth account
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password: password.trim(),
          options: {
            data: {
              full_name: fullName.trim(),
              role: 'teacher',
              phone: phone.trim() || null,
            },
          },
        });

        // 4. Restore admin session immediately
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
            role: 'teacher',
            phone: phone.trim() || null,
            is_active: true,
            plain_password: password.trim(),
          }, { onConflict: 'id' });
        }
      } finally {
        // 5. Always clear the flag
        setIsCreatingUser(false);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('تم إنشاء حساب المدرس بنجاح! ✅');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل إنشاء الحساب');
    },
  });

  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: string) => {
      // 1. Safety check: Verify if teacher has attendance sessions
      const { count: sessionsCount, error: sErr } = await supabase
        .from('attendance_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', id);
      if (sErr) throw sErr;
      if (sessionsCount && sessionsCount > 0) {
        throw new Error(`⚠️ لا يمكن حذف المعلم لوجود ${sessionsCount} محاضرة/جلسة حضور مسجلة باسمه! لحماية البيانات وسجلات الطلاب والرواتب، تم منع الحذف.`);
      }

      // 2. Safety check: Verify if teacher has manual lectures in teacher_lecture_log
      const { count: logsCount, error: lErr } = await supabase
        .from('teacher_lecture_log')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', id);
      if (lErr) throw lErr;
      if (logsCount && logsCount > 0) {
        throw new Error(`⚠️ لا يمكن حذف المعلم لوجود ${logsCount} محاضرة مسجلة في سجل الرواتب والمحاضرات الإضافية! لحماية الحسابات، تم منع الحذف.`);
      }

      // 3. Safety check: Verify if teacher is assigned to any groups
      const { count: groupsCount, error: gErr } = await supabase
        .from('group_teachers')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', id);
      if (gErr) throw gErr;
      if (groupsCount && groupsCount > 0) {
        throw new Error(`⚠️ لا يمكن حذف المعلم لأنه مرتبط بـ ${groupsCount} مجموعة حالية! يرجى إزالة المعلم من المجموعات أولاً.`);
      }

      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('تم حذف حساب المعلم بنجاح');
      setDeletingTeacher(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل حذف المعلم');
    },
  });

  const closeModal = () => {
    setIsAddModalOpen(false);
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('password123');
  };

  const filteredTeachers = teachers.filter(
    (t) =>
      t.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const bulkImportMutation = useMutation({
    mutationFn: async () => {
      const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) throw new Error('Please enter at least one line of teacher data.');

      const newTeachers = lines.map((line) => {
        const parts = line.split(',').map((p) => p.trim());
        const fullName = parts[0] || 'Teacher';
        const email = (parts[1] || `${fullName.toLowerCase().replace(/\s+/g, '')}@bayan.edu`).toLowerCase();
        const phone = parts[2] || null;
        return {
          id: crypto.randomUUID(),
          email,
          full_name: fullName,
          role: 'teacher',
          phone,
          is_active: true,
        };
      });

      const { error } = await supabase.from('profiles').insert(newTeachers);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Bulk teachers imported successfully!');
      setIsBulkModalOpen(false);
      setBulkText('');
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to bulk import teachers');
    },
  });

  return (
    <AppShell title="Teachers Management">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100">Faculty & Teachers</h1>
            <p className="text-sm text-gray-500">Manage teaching staff profiles, schedules, and payroll.</p>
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
              Add Teacher
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Search by teacher name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-gray-500" />}
            />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : (
          <Table
            headers={['Teacher', 'Contact', 'Role Status', 'Joined Date', 'Actions']}
            isEmpty={filteredTeachers.length === 0}
            emptyMessage="No teachers found."
          >
            {filteredTeachers.map((teacher) => (
              <Tr key={teacher.id} className="cursor-pointer hover:bg-gray-800/60" onClick={() => setSelectedDetailTeacher(teacher)}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar name={teacher.full_name} src={teacher.avatar_url} size="md" />
                    <div>
                      <p className="font-medium text-gray-100">{teacher.full_name}</p>
                      <p className="text-xs text-gray-500">ID: {teacher.id.slice(0, 8)}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <div className="text-sm">
                    <p className="text-gray-300 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-gray-500" />
                      {teacher.email}
                    </p>
                    {teacher.phone && (
                      <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                        <Phone className="h-3.5 w-3.5 text-gray-500" />
                        {teacher.phone}
                      </p>
                    )}
                  </div>
                </Td>
                <Td>
                  <Badge variant="purple" size="sm">Faculty</Badge>
                </Td>
                <Td className="text-gray-400">{formatDate(teacher.created_at)}</Td>
                <Td>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setSelectedDetailTeacher(teacher)}
                      className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                      title="View Teacher Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeletingTeacher(teacher)}
                      className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Delete Teacher Account"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Td>
              </Tr>
            ))}
          </Table>
        )}

        {/* Modal: Add Teacher */}
        <Modal
          open={isAddModalOpen}
          onClose={closeModal}
          title="Add New Faculty Teacher"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>Cancel</Button>
              <Button loading={createTeacherMutation.isPending} onClick={() => createTeacherMutation.mutate()}>
                Create Teacher Account
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input label="Full Name" placeholder="e.g. أ. فاطمة حسن (Fāṭima Ḥasan)" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Email Address" type="email" placeholder="fatima.hassan@teacher.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Phone Number" placeholder="+20 100-000-0201" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input label="Default Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </Modal>

        {/* Modal: Bulk Import Teachers */}
        <Modal
          open={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          title="Bulk Import Faculty Accounts"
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
              Paste faculty records below (1 per line). Format: <code className="text-indigo-400">Full Name, Email, Phone</code>
            </p>
            <textarea
              className="w-full h-40 p-3 bg-gray-900 border border-gray-800 rounded-xl text-sm font-mono text-gray-200 focus:border-indigo-500 focus:outline-none"
              placeholder={`أ. فاطمة حسن, fatima@teacher.com, +20 100-000-0201\nد. أحمد نور, ahmed.nour@teacher.com, +20 111-000-0302`}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
            />
          </div>
        </Modal>

        {/* Modal: Teacher Detail View */}
        <TeacherDetailModal
          open={!!selectedDetailTeacher}
          onClose={() => setSelectedDetailTeacher(null)}
          teacher={selectedDetailTeacher}
        />

        {/* Modal: Confirm Delete */}
        <ConfirmModal
          open={!!deletingTeacher}
          onClose={() => setDeletingTeacher(null)}
          onConfirm={() => deletingTeacher && deleteTeacherMutation.mutate(deletingTeacher.id)}
          title="حذف حساب المعلم"
          message={`هل أنت متأكد من رغبتك في حذف حساب المعلم "${deletingTeacher?.full_name}"؟ سيتم فحص النظام أولاً ومنع الحذف تلقائياً إذا كان لديه أي محاضرات أو مجموعات مسجلة لحماية البيانات.`}
          confirmLabel="حذف المعلم"
          loading={deleteTeacherMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
