import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, BookMarked, FileText, Download, Trash2, Upload, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal, ConfirmModal } from '../../components/ui/Modal';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import toast from 'react-hot-toast';
import type { Note, Group } from '../../types';

export default function TeacherNotesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [isOpen, setIsOpenState] = useState(() => {
    return sessionStorage.getItem('notes_upload_open') === 'true';
  });
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);

  const [title, setTitleState] = useState(() => {
    return sessionStorage.getItem('notes_upload_title') || '';
  });
  const [description, setDescriptionState] = useState(() => {
    return sessionStorage.getItem('notes_upload_desc') || '';
  });
  const [groupId, setGroupIdState] = useState(() => {
    return sessionStorage.getItem('notes_upload_group') || '';
  });

  const setIsOpen = (val: boolean) => {
    setIsOpenState(val);
    sessionStorage.setItem('notes_upload_open', String(val));
  };

  const setTitle = (val: string) => {
    setTitleState(val);
    sessionStorage.setItem('notes_upload_title', val);
  };

  const setDescription = (val: string) => {
    setDescriptionState(val);
    sessionStorage.setItem('notes_upload_desc', val);
  };

  const setGroupId = (val: string) => {
    setGroupIdState(val);
    sessionStorage.setItem('notes_upload_group', val);
  };

  // استخدم ref لحفظ الملف بشكل دائم على الموبايل
  // لأن الـ PWA بتعمل remount للـ state لما المستخدم يرجع من file picker
  const fileRef = useRef<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');

  const { data: groups = [] } = useQuery({
    queryKey: ['teacher-groups', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('group_teachers')
        .select('groups(id, name)')
        .eq('teacher_id', user.id);
      if (error) throw error;
      return (data?.map((d: any) => d.groups) || []) as Group[];
    },
  });

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['teacher-notes', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notes')
        .select('*, groups(name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const safeGroups = groups ?? [];
  const safeNotes = notes ?? [];

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!fileRef.current) throw new Error('يرجى اختيار ملف PDF للرفع');
      if (!groupId) throw new Error('يرجى اختيار المجموعة المستهدفة');
      if (!title.trim()) throw new Error('يرجى كتابة عنوان المذكرة أو الملف');

      let fileUrl = '#';
      if (user && fileRef.current) {
        // Sanitize file extension and unique name
        const fileExt = fileRef.current.name.split('.').pop() || 'pdf';
        const cleanName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
        const filePath = `${user.id}/${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from('notes')
          .upload(filePath, fileRef.current, {
            cacheControl: '3600',
            upsert: true,
          });

        if (uploadError) {
          throw new Error(`خطأ في رفع الملف: ${uploadError.message}. تأكد من تفعيل صلاحيات سلة التخزين.`);
        }

        const { data: urlData } = supabase.storage.from('notes').getPublicUrl(filePath);
        fileUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('notes').insert([
        {
          title: title.trim(),
          description: description.trim() || null,
          group_id: groupId,
          teacher_id: user?.id,
          file_url: fileUrl,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-notes'] });
      toast.success('✅ تم رفع ونشر المذكرة بنجاح للطلاب!');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل رفع المذكرة');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-notes'] });
      toast.success('تم حذف المذكرة');
      setDeletingNote(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'فشل حذف المذكرة');
    },
  });

  const closeModal = () => {
    setIsOpen(false);
    setTitle('');
    setDescription('');
    setGroupId('');
    fileRef.current = null;
    setFileName('');
    setFileSize('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    sessionStorage.removeItem('notes_upload_open');
    sessionStorage.removeItem('notes_upload_title');
    sessionStorage.removeItem('notes_upload_desc');
    sessionStorage.removeItem('notes_upload_group');
  };

  return (
    <AppShell title="المذكرات والملفات التعليمية">
      <div className="space-y-6 page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
              <FileText className="h-6 w-6 text-indigo-400" />
              <span>المذكرات والملفات التعليمية (PDF)</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              رفع وتنزيل مذكرات الـ PDF، أوراق العمل، والمواد الدراسية الخاصة بمجموعاتك.
            </p>
          </div>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsOpen(true)}>
            رفع مذكرة PDF جديدة
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : safeNotes.length === 0 ? (
          <Card className="text-center py-16 text-gray-500">
            <BookMarked className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لم يتم رفع أي مذكرات حتى الآن</p>
            <p className="text-xs text-gray-500 mt-1">اضغط زر "رفع مذكرة PDF جديدة" لمشاركة الملفات مع طلابك.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {safeNotes.map((note) => (
              <Card key={note.id} hover className="flex flex-col justify-between border-gray-800">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="purple" size="sm">{note.groups?.name || 'مجموعة'}</Badge>
                    <button 
                      onClick={() => setDeletingNote(note)} 
                      className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="حذف المذكرة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <CardHeader
                    title={note.title}
                    subtitle={note.description || ''}
                    icon={<BookMarked className="h-5 w-5 text-indigo-400" />}
                  />
                </div>
                <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between text-xs">
                  <span className="text-gray-500">{formatDate(note.created_at)}</span>
                  {note.file_url && note.file_url !== '#' ? (
                    <a
                      href={note.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-semibold bg-indigo-500/10 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>تحميل PDF</span>
                    </a>
                  ) : (
                    <span className="text-gray-500 text-xs">لا يوجد ملف مرفق</span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}

        <Modal
          open={isOpen}
          onClose={closeModal}
          closeOnOverlayClick={false}
          title="رفع مذكرة أو ملف PDF جديد"
          footer={
            <>
              <Button variant="secondary" onClick={closeModal} disabled={uploadMutation.isPending}>
                إلغاء
              </Button>
              <Button loading={uploadMutation.isPending} onClick={() => uploadMutation.mutate()}>
                نشر الملف
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Input 
              label="عنوان المذكرة أو الملف" 
              placeholder="مثال: مذكرة القواعد النحوية، مراجعة الوحدة الأولى..." 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
            />
            <Input 
              label="الوصف أو الملاحظات (اختياري)" 
              placeholder="وصف مختصر لمحتوى الملف..." 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
            />
            <Select
              label="المجموعة المستهدفة"
              options={safeGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="اختر المجموعة..."
            />
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                اختر ملف الـ PDF من جهازك
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                ref={fileInputRef}
                onChange={(e) => {
                  const selected = e.target.files?.[0] || null;
                  // حفظ الملف في ref فوراً عشان يصمد على الموبايل لو الـ app اتعملت remount
                  fileRef.current = selected;
                  if (selected) {
                    setFileName(selected.name);
                    setFileSize((selected.size / 1024 / 1024).toFixed(2) + ' MB');
                  } else {
                    setFileName('');
                    setFileSize('');
                  }
                }}
                className="w-full text-xs text-gray-400 file:mr-3 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-800 file:text-indigo-400 hover:file:bg-gray-700 cursor-pointer border border-gray-700 rounded-lg p-1"
              />
              {fileName ? (
                <p className="text-xs text-emerald-400 mt-1.5 flex items-center gap-1 font-mono">
                  <span>📄 تم اختيار: {fileName} ({fileSize})</span>
                </p>
              ) : (
                <p className="text-xs text-gray-500 mt-1.5">
                  لم يتم اختيار ملف بعد
                </p>
              )}
            </div>
          </div>
        </Modal>

        <ConfirmModal
          open={!!deletingNote}
          onClose={() => setDeletingNote(null)}
          onConfirm={() => {
            if (deletingNote) deleteMutation.mutate(deletingNote.id);
          }}
          title="حذف المذكرة"
          message={`هل أنت متأكد من حذف مذكرة "${deletingNote?.title || ''}"؟ لن يتمكن الطلاب من تحميلها بعد الآن.`}
          confirmLabel="نعم، حذف المذكرة"
          loading={deleteMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
