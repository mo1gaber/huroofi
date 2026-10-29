import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Users, Trash2, Eye, Edit2, Globe, Building2, Archive, ArchiveRestore, AlertTriangle } from 'lucide-react';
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
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null);
  const [archivingGroup, setArchivingGroup] = useState<Group | null>(null);
  const [unarchivingGroup, setUnarchivingGroup] = useState<Group | null>(null);
  const [selectedDetailGroup, setSelectedDetailGroup] = useState<Group | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');

  // Create form state
  const [name, setName] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [academicYear, setAcademicYear] = useState('2025');
  const [isOnline, setIsOnline] = useState(false);
  const [sessionPrice, setSessionPrice] = useState('100');

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editClassId, setEditClassId] = useState('');
  const [editSubjectId, setEditSubjectId] = useState('');
  const [editAcademicYear, setEditAcademicYear] = useState('2025');
  const [editIsOnline, setEditIsOnline] = useState(false);
  const [editSessionPrice, setEditSessionPrice] = useState('100');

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

  const activeGroups = safeGroups.filter((g: any) => !g.is_archived);
  const archivedGroups = safeGroups.filter((g: any) => Boolean(g.is_archived));
  const displayedGroups = activeTab === 'active' ? activeGroups : archivedGroups;

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from('groups').insert([
        { 
          name: name.trim(), 
          class_id: classId || null, 
          subject_id: subjectId || null, 
          academic_year: academicYear,
          is_online: isOnline,
          session_price: parseFloat(sessionPrice) || 100,
        },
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
      toast.success('تم إنشاء المجموعة بنجاح ✅');
      closeModal();
    },
    onError: (err: any) => {
      if (err.message?.includes('session_price')) {
        toast.error('يرجى تنفيذ سكريبت add_groups_session_price.sql في Supabase لإضافة عمود سعر الحصة');
      } else {
        toast.error(err.message || 'فشل إنشاء المجموعة');
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingGroup) return;
      const { error } = await supabase.from('groups').update({
        name: editName.trim(),
        class_id: editClassId || null,
        subject_id: editSubjectId || null,
        academic_year: editAcademicYear,
        is_online: editIsOnline,
        session_price: parseFloat(editSessionPrice) || 100,
      }).eq('id', editingGroup.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      toast.success('تم تعديل المجموعة بنجاح ✅');
      setEditingGroup(null);
    },
    onError: (err: any) => {
      if (err.message?.includes('session_price')) {
        toast.error('يرجى تنفيذ سكريبت add_groups_session_price.sql في Supabase لإضافة عمود سعر الحصة');
      } else {
        toast.error(err.message || 'فشل تعديل المجموعة');
      }
    },
  });

  // Safe delete with session protection
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      // 1. Check if group has past attendance sessions
      const { count, error: countErr } = await supabase
        .from('attendance_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', id);
      if (countErr) throw countErr;

      if (count && count > 0) {
        throw new Error(`⚠️ لا يمكن حذف هذه المجموعة نهائياً لأن لديها (${count}) محاضرة سابقة مسجلة ومحسوبة في رواتب المدرسين! لحماية المحاضرات والرواتب، يرجى استخدام ميزة «أرشفة المجموعة» بدلاً من الحذف.`);
      }

      const { error } = await supabase.from('groups').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      queryClient.invalidateQueries({ queryKey: ['admin-groups-list'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-assigned-groups'] });
      toast.success('تم حذف المجموعة');
      setDeletingGroup(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل حذف المجموعة', { duration: 6000 });
    },
  });

  // Archive / Unarchive mutation
  const toggleArchiveMutation = useMutation({
    mutationFn: async ({ id, isArchived }: { id: string; isArchived: boolean }) => {
      const { error } = await supabase.from('groups').update({ is_archived: isArchived }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      queryClient.invalidateQueries({ queryKey: ['admin-groups-list'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-assigned-groups'] });
      queryClient.invalidateQueries({ queryKey: ['groups-select'] });
      toast.success(vars.isArchived ? 'تم أرشفة المجموعة بنجاح 📁' : 'تم استعادة المجموعة وتنشيطها بنجاح 🚀');
      setArchivingGroup(null);
      setUnarchivingGroup(null);
    },
    onError: (err: any) => {
      if (err.message?.includes('is_archived')) {
        toast.error('يرجى تنفيذ سكريبت add_groups_archive.sql في Supabase أولاً لإضافة خاصية الأرشفة');
      } else {
        toast.error(err.message || 'فشل تغيير حالة الأرشفة');
      }
    },
  });

  const openEditModal = (group: any) => {
    setEditingGroup(group);
    setEditName(group.name || '');
    setEditClassId(group.class_id || '');
    setEditSubjectId(group.subject_id || '');
    setEditAcademicYear(group.academic_year || '2025');
    setEditIsOnline(!!group.is_online);
    setEditSessionPrice(group.session_price != null ? String(group.session_price) : '100');
  };

  const closeModal = () => {
    setIsOpen(false);
    setName('');
    setClassId('');
    setSubjectId('');
    setTeacherId('');
    setIsOnline(false);
    setSessionPrice('100');
  };

  return (
    <AppShell title="إدارة المجموعات والصفوف">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
              <Users className="h-6 w-6 text-indigo-400" />
              <span>المجموعات الدراسية (سنتر وأونلاين)</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              تنظيم المجموعات وتحديد نوع الحضور: سنتر (يتطلب QR و GPS) أو أونلاين (تحضير يدوي بدون QR).
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            إنشاء مجموعة جديدة
          </Button>
        </div>

        {/* Tabs: Active vs Archived */}
        <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'active'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'bg-gray-800/60 text-gray-400 hover:text-gray-200 hover:bg-gray-800'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>المجموعات النشطة</span>
            <span className="bg-black/30 text-xs px-2 py-0.5 rounded-full font-mono">
              {activeGroups.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('archived')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'archived'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                : 'bg-gray-800/60 text-gray-400 hover:text-gray-200 hover:bg-gray-800'
            }`}
          >
            <Archive className="h-4 w-4" />
            <span>المجموعات المؤرشفة</span>
            <span className="bg-black/30 text-xs px-2 py-0.5 rounded-full font-mono">
              {archivedGroups.length}
            </span>
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : displayedGroups.length === 0 ? (
          <div className="text-center py-12 bg-gray-900/40 rounded-2xl border border-gray-800 p-8">
            {activeTab === 'active' ? (
              <>
                <Users className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                <p className="text-base font-semibold text-gray-300">لا توجد مجموعات نشطة حالياً</p>
                <p className="text-xs text-gray-500 mt-1">اضغط على زر «إنشاء مجموعة جديدة» للبدء.</p>
              </>
            ) : (
              <>
                <Archive className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                <p className="text-base font-semibold text-gray-300">لا توجد مجموعات مؤرشفة</p>
                <p className="text-xs text-gray-500 mt-1">المجموعات المنتهية أو غير المستخدمة التي تقوم بأرشفتها ستظهر هنا لحماية محاضراتها وسجلات الرواتب.</p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedGroups.map((group) => {
              const isArchived = Boolean(group.is_archived);

              return (
                <Card
                  key={group.id}
                  hover
                  className={`cursor-pointer flex flex-col justify-between transition-all ${
                    isArchived
                      ? 'border-amber-900/40 bg-gray-950/80 opacity-90 hover:border-amber-500/50'
                      : 'border-gray-800 hover:border-indigo-500/40'
                  }`}
                  onClick={() => setSelectedDetailGroup(group)}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant={isArchived ? 'warning' : 'purple'} size="sm">
                          {group.classes?.name || 'الصف'}
                        </Badge>
                        {isArchived && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-950/80 border border-amber-500/40 px-2 py-0.5 rounded-full font-mono">
                            <Archive className="h-3 w-3" /> مؤرشفة
                          </span>
                        )}
                        {group.is_online ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                            <Globe className="h-3 w-3" /> أونلاين
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                            <Building2 className="h-3 w-3" /> سنتر
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {!isArchived ? (
                          <>
                            <button 
                              onClick={() => openEditModal(group)} 
                              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="تعديل اسم ونوع المجموعة"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setSelectedDetailGroup(group)} 
                              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="عرض الطلاب والتفاصيل"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setArchivingGroup(group)} 
                              className="p-1.5 text-gray-400 hover:text-amber-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="أرشفة المجموعة (حماية المحاضرات والرواتب وإخفاء الجروب من المواعيد النشطة)"
                            >
                              <Archive className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setDeletingGroup(group)} 
                              className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="حذف المجموعة"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              onClick={() => setSelectedDetailGroup(group)} 
                              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="عرض الطلاب والتفاصيل"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setUnarchivingGroup(group)} 
                              className="p-1.5 text-amber-400 hover:text-emerald-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="استعادة وتنشيط المجموعة"
                            >
                              <ArchiveRestore className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setDeletingGroup(group)} 
                              className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-colors"
                              title="حذف المجموعة"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <h3 className="font-bold text-lg text-gray-100 mt-2.5">{group.name}</h3>
                    <div className="flex items-center justify-between mt-2 gap-2 flex-wrap">
                      <p className="text-xs text-gray-400">المادة: {group.subjects?.name || 'عام'}</p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(group);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2.5 py-1 rounded-lg hover:border-amber-400 hover:bg-amber-950/90 transition-all font-mono"
                        title="اضغط لتعديل سعر الحصة"
                      >
                        <span>💰 {group.session_price ?? 100} ج / حصة</span>
                        <Edit2 className="h-3 w-3 opacity-60" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-indigo-400" />
                      كشف الطلاب المسجلين
                    </span>
                    <span className="font-mono text-gray-500">عام {group.academic_year}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Modal: Create Group */}
        <Modal
          open={isOpen}
          onClose={closeModal}
          title="إنشاء مجموعة دراسية جديدة"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal}>إلغاء</Button>
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>حفظ المجموعة</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input 
              label="اسم المجموعة" 
              placeholder="مثال: لغة عربية — مستوى أول (صف أ)" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />

            {/* Online / Offline Toggle */}
            <div>
              <label className="block text-xs font-semibold text-gray-200 mb-1.5">
                نوع ونظام حضور المجموعة
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsOnline(false)}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1 text-xs transition-all ${
                    !isOnline 
                      ? 'bg-indigo-950/40 border-indigo-500 text-indigo-200 font-bold shadow-sm shadow-indigo-950' 
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'
                  }`}
                >
                  <Building2 className="h-5 w-5 text-indigo-400" />
                  <span>🏫 حضوري في السنتر</span>
                  <span className="text-[10px] text-gray-400 font-normal">تسجيل حضور بالـ QR + GPS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsOnline(true)}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1 text-xs transition-all ${
                    isOnline 
                      ? 'bg-cyan-950/40 border-cyan-500 text-cyan-200 font-bold shadow-sm shadow-cyan-950' 
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'
                  }`}
                >
                  <Globe className="h-5 w-5 text-cyan-400" />
                  <span>🌐 أونلاين (عن بعد)</span>
                  <span className="text-[10px] text-gray-400 font-normal">تحضير يدوي عادي بدون QR</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="الصف الدراسي"
                options={safeClasses.map((c) => ({ value: c.id, label: c.name }))}
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                placeholder="اختر الصف..."
              />
              <Input 
                label="سعر الحصة (جنيه)" 
                type="number"
                min="0"
                step="5"
                placeholder="100" 
                value={sessionPrice} 
                onChange={(e) => setSessionPrice(e.target.value)} 
              />
            </div>
            <Select
              label="المادة الدراسية"
              options={safeSubjects.map((s) => ({ value: s.id, label: s.name }))}
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              placeholder="اختر المادة..."
            />
            <Select
              label="تعيين المدرس الأساسي"
              options={safeTeachers.map((t) => ({ value: t.id, label: t.full_name }))}
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              placeholder="اختر المدرس..."
            />
            <Input label="العام الدراسي" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} />
          </div>
        </Modal>

        {/* Modal: Edit Group */}
        <Modal
          open={!!editingGroup}
          onClose={() => setEditingGroup(null)}
          title="تعديل بيانات المجموعة"
          footer={
            <>
              <Button variant="secondary" onClick={() => setEditingGroup(null)}>إلغاء</Button>
              <Button loading={updateMutation.isPending} onClick={() => updateMutation.mutate()}>حفظ التعديلات</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input 
              label="اسم المجموعة" 
              placeholder="مثال: لغة عربية — مستوى أول" 
              value={editName} 
              onChange={(e) => setEditName(e.target.value)} 
            />

            {/* Online / Offline Toggle */}
            <div>
              <label className="block text-xs font-semibold text-gray-200 mb-1.5">
                نوع ونظام حضور المجموعة
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEditIsOnline(false)}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1 text-xs transition-all ${
                    !editIsOnline 
                      ? 'bg-indigo-950/40 border-indigo-500 text-indigo-200 font-bold shadow-sm shadow-indigo-950' 
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'
                  }`}
                >
                  <Building2 className="h-5 w-5 text-indigo-400" />
                  <span>🏫 حضوري في السنتر</span>
                  <span className="text-[10px] text-gray-400 font-normal">تسجيل حضور بالـ QR + GPS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEditIsOnline(true)}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1 text-xs transition-all ${
                    editIsOnline 
                      ? 'bg-cyan-950/40 border-cyan-500 text-cyan-200 font-bold shadow-sm shadow-cyan-950' 
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'
                  }`}
                >
                  <Globe className="h-5 w-5 text-cyan-400" />
                  <span>🌐 أونلاين (عن بعد)</span>
                  <span className="text-[10px] text-gray-400 font-normal">تحضير يدوي عادي بدون QR</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="الصف الدراسي"
                options={safeClasses.map((c) => ({ value: c.id, label: c.name }))}
                value={editClassId}
                onChange={(e) => setEditClassId(e.target.value)}
                placeholder="اختر الصف..."
              />
              <Input 
                label="سعر الحصة (جنيه)" 
                type="number"
                min="0"
                step="5"
                placeholder="100" 
                value={editSessionPrice} 
                onChange={(e) => setEditSessionPrice(e.target.value)} 
              />
            </div>
            <Select
              label="المادة الدراسية"
              options={safeSubjects.map((s) => ({ value: s.id, label: s.name }))}
              value={editSubjectId}
              onChange={(e) => setEditSubjectId(e.target.value)}
              placeholder="اختر المادة..."
            />
            <Input label="العام الدراسي" value={editAcademicYear} onChange={(e) => setEditAcademicYear(e.target.value)} />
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
          title="حذف المجموعة"
          message={`هل أنت متأكد من حذف مجموعة "${deletingGroup?.name}"؟ ملاحظة: إذا كان للمجموعة محاضرات سابقة، لن يتم حذفها لحماية الرواتب وسيُطلب منك أرشفتها بدلاً من ذلك.`}
          confirmLabel="نعم، حذف المجموعة"
          confirmVariant="danger"
          loading={deleteMutation.isPending}
        />

        {/* Modal: Confirm Archive */}
        <ConfirmModal
          open={!!archivingGroup}
          onClose={() => setArchivingGroup(null)}
          onConfirm={() => archivingGroup && toggleArchiveMutation.mutate({ id: archivingGroup.id, isArchived: true })}
          title="أرشفة المجموعة"
          message={`هل أنت متأكد من أرشفة مجموعة "${archivingGroup?.name}"؟ ستختفي المجموعة من المجموعات النشطة ومن جداول الحصص الجديدة، مع الحفاظ الكامل على كافة المحاضرات وسجلات الحضور والرواتب السابقة بنسبة 100% دون أن يتأثر أي حساب.`}
          confirmLabel="نعم، أرشفة المجموعة 📁"
          confirmVariant="primary"
          loading={toggleArchiveMutation.isPending}
        />

        {/* Modal: Confirm Unarchive */}
        <ConfirmModal
          open={!!unarchivingGroup}
          onClose={() => setUnarchivingGroup(null)}
          onConfirm={() => unarchivingGroup && toggleArchiveMutation.mutate({ id: unarchivingGroup.id, isArchived: false })}
          title="استعادة وتنشيط المجموعة"
          message={`هل تريد استعادة مجموعة "${unarchivingGroup?.name}" وإعادتها إلى قائمة المجموعات النشطة وجدول الحصص؟`}
          confirmLabel="استعادة وتنشيط 🚀"
          confirmVariant="primary"
          loading={toggleArchiveMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
