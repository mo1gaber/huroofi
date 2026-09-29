import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, BookMarked, Download, User, Calendar, ExternalLink, Search } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton } from '../../components/ui/Spinner';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils';
import { useTranslation } from 'react-i18next';

export default function StudentNotesPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch student's groups
  const { data: myGroups = [] } = useQuery({
    queryKey: ['student-enrolled-groups', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('group_members')
        .select('groups(id, name)')
        .eq('student_id', user.id);
      if (error) throw error;
      return (data?.map((d: any) => d.groups) || []).filter(Boolean);
    },
  });

  // Fetch notes for the student's groups
  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['student-study-notes', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: memberData } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('student_id', user.id);
      
      const groupIds = memberData?.map(m => m.group_id) || [];
      if (groupIds.length === 0) return [];

      const { data, error } = await supabase
        .from('notes')
        .select('*, groups(id, name), profiles:teacher_id(full_name)')
        .in('group_id', groupIds)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as any[]) || [];
    },
  });

  const filteredNotes = notes.filter((note) => {
    const matchesGroup = selectedGroup === 'all' || note.group_id === selectedGroup;
    const matchesSearch = !searchQuery.trim() || 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (note.description && note.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesGroup && matchesSearch;
  });

  return (
    <AppShell title={t('nav.notes') || 'المذكرات والملفات التعليمية'}>
      <div className="space-y-6 page-enter">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-2">
              <FileText className="h-6 w-6 text-sky-400" />
              <span>المذكرات والمواد الدراسية (PDF)</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              تحميل وقراءة مذكرات المحاضرات وأوراق العمل المرفوعة من معلميك.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 bg-gray-900 p-3.5 rounded-xl border border-gray-800">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-gray-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="ابحث عن اسم المذكرة أو الموضوع..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-800 text-sm text-gray-200 placeholder-gray-500 rounded-lg pl-9 pr-3 py-2 border border-gray-700 focus:outline-none focus:border-sky-500"
            />
          </div>

          {myGroups.length > 1 && (
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="bg-gray-800 text-sm text-gray-200 rounded-lg px-3 py-2 border border-gray-700 focus:outline-none focus:border-sky-500"
            >
              <option value="all">جميع المجموعات</option>
              {myGroups.map((g: any) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          )}
        </div>

        {/* Notes Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : filteredNotes.length === 0 ? (
          <Card className="text-center py-16 text-gray-500 border-gray-800">
            <BookMarked className="h-12 w-12 mx-auto text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-300">لا توجد مذكرات أو ملفات متاحة حالياً</p>
            <p className="text-xs text-gray-500 mt-1">عندما يقوم المعلم برفع مذكرة لمجموعتك، ستظهر هنا فوراً.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredNotes.map((note) => (
              <Card key={note.id} hover className="flex flex-col justify-between border-gray-800 bg-gray-900/60">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant="purple" size="sm">
                      {note.groups?.name || 'مجموعة'}
                    </Badge>
                    <span className="text-[11px] text-gray-400 flex items-center gap-1 font-mono">
                      <Calendar className="h-3 w-3 text-gray-500" />
                      {formatDate(note.created_at)}
                    </span>
                  </div>

                  <CardHeader
                    title={note.title}
                    subtitle={note.description || ''}
                    icon={<FileText className="h-5 w-5 text-sky-400" />}
                  />

                  {note.profiles?.full_name && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-2">
                      <User className="h-3.5 w-3.5 text-indigo-400" />
                      <span>المعلم: {note.profiles.full_name}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between">
                  {note.file_url && note.file_url !== '#' ? (
                    <a
                      href={note.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 py-2 rounded-xl transition-all"
                    >
                      <Download className="h-4 w-4" />
                      <span>تحميل / فتح ملف الـ PDF</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  ) : (
                    <span className="text-xs text-gray-500 italic">لا يوجد ملف مرفق</span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
