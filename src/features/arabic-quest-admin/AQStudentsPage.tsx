import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Plus, Search, User, Crown, Shield, ToggleLeft, ToggleRight,
  BookOpen, Key, ChevronDown, ChevronUp, Zap, Flame,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AppShell } from '../../components/layout/AppShell';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

// ── Create student modal ─────────────────────────────────────────────────────

const createSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  student_category: z.enum(['bayan_center', 'external']),
  preferred_language: z.enum(['zh', 'ar', 'en']),
});
type CreateForm = z.infer<typeof createSchema>;

function CreateStudentModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { t } = useTranslation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CreateForm>({
    resolver: zodResolver(createSchema) as any,
    defaultValues: { student_category: 'bayan_center', preferred_language: 'zh' },
  });

  const onSubmit: SubmitHandler<CreateForm> = async (values) => {
    try {
      // Use Supabase Edge Function to create user securely
      const { data: fnData, error: fnErr } = await supabase.functions.invoke('create-user', {
        body: {
          email: values.email,
          password: values.password,
          full_name: values.full_name,
          role: 'student',
          student_category: values.student_category,
          preferred_language: values.preferred_language,
        },
      });
      if (fnErr || fnData?.error) throw new Error(fnErr?.message ?? fnData?.error);
      toast.success('学员账户创建成功！');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '创建失败';
      toast.error(msg.includes('already') ? '该邮箱已注册' : '创建失败：' + msg);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md card-dark p-6"
        style={{ borderColor: 'rgba(216,182,108,0.3)' }}
      >
        <h2 className="text-lg font-bold mb-5" style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}>
          创建学员账户
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>姓名</label>
            <input {...register('full_name')} placeholder="学员姓名" className="input-dark w-full px-4 py-2.5 text-sm" />
            {errors.full_name && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>姓名至少2个字符</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>邮箱</label>
            <input {...register('email')} type="email" placeholder="student@example.com" className="input-dark w-full px-4 py-2.5 text-sm" />
            {errors.email && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>请输入有效邮箱</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>初始密码</label>
            <input {...register('password')} type="text" placeholder="至少6位" className="input-dark w-full px-4 py-2.5 text-sm" />
            {errors.password && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>密码至少6位</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>学员类型</label>
            <select {...register('student_category')} className="input-dark w-full px-4 py-2.5 text-sm">
              <option value="bayan_center">🎓 百言教育学员（免费全部访问）</option>
              <option value="external">👤 独立学员（订阅制）</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>界面语言</label>
            <select {...register('preferred_language')} className="input-dark w-full px-4 py-2.5 text-sm">
              <option value="zh">🇨🇳 中文</option>
              <option value="en">🇬🇧 English</option>
              <option value="ar">🇸🇦 العربية</option>
            </select>
          </div>

          <div
            className="p-3 rounded-xl text-xs"
            style={{ background: 'rgba(216,182,108,0.06)', border: '1px solid rgba(216,182,108,0.18)', color: '#B8B8B8' }}
          >
            💡 账户创建后，请将邮箱和密码提供给学员，他们可直接登录。
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 py-2.5 text-sm">取消</button>
            <button type="submit" disabled={isSubmitting} className="btn-gold flex-1 py-2.5 text-sm disabled:opacity-50">
              {isSubmitting ? '创建中...' : '创建账户'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ── Student row ──────────────────────────────────────────────────────────────

function StudentRow({ student, onToggle }: { student: any; onToggle: (id: string, active: boolean) => void }) {
  const [expanded, setExpanded] = useState(false);
  const isBayan = student.student_category === 'bayan_center';

  return (
    <div className="card-dark overflow-hidden mb-2">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center gap-3 p-4 text-left"
      >
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
          style={{ background: isBayan ? 'rgba(216,182,108,0.2)' : 'rgba(255,255,255,0.08)', color: isBayan ? '#D8B66C' : '#777' }}
        >
          {student.full_name?.[0] ?? '?'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-white truncate">{student.full_name}</p>
            {isBayan && <Crown className="h-3.5 w-3.5 flex-shrink-0" style={{ color: '#D8B66C' }} />}
          </div>
          <p className="text-xs truncate" style={{ color: '#777' }}>{student.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{
              background: student.is_active ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
              color: student.is_active ? '#4ade80' : '#f87171',
              border: `1px solid ${student.is_active ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
            }}
          >
            {student.is_active ? '活跃' : '已停用'}
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" style={{ color: '#555' }} /> : <ChevronDown className="h-4 w-4" style={{ color: '#555' }} />}
        </div>
      </button>

      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="px-4 pb-4"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div className="pt-3 grid grid-cols-3 gap-3 mb-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <Zap className="h-3.5 w-3.5" style={{ color: '#D8B66C' }} />
                <span className="text-sm font-bold text-white">{(student.xp_total ?? 0).toLocaleString()}</span>
              </div>
              <p className="text-xs" style={{ color: '#555' }}>总XP</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <Flame className="h-3.5 w-3.5" style={{ color: '#FF6B2B' }} />
                <span className="text-sm font-bold text-white">{student.current_streak ?? 0}</span>
              </div>
              <p className="text-xs" style={{ color: '#555' }}>连续天数</p>
            </div>
            <div className="text-center">
              <span className="text-sm font-bold text-white">{isBayan ? '百言' : '独立'}</span>
              <p className="text-xs" style={{ color: '#555' }}>类型</p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onToggle(student.id, !student.is_active)}
              className="flex items-center gap-1.5 flex-1 justify-center py-2 rounded-lg text-xs font-medium transition-colors"
              style={{
                background: student.is_active ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                border: `1px solid ${student.is_active ? 'rgba(239,68,68,0.25)' : 'rgba(34,197,94,0.25)'}`,
                color: student.is_active ? '#f87171' : '#4ade80',
              }}
            >
              {student.is_active ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
              {student.is_active ? '停用账户' : '启用账户'}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AQStudentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'bayan' | 'external'>('all');
  const [showCreate, setShowCreate] = useState(false);

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['aq-admin-students'],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      await supabase.from('profiles').update({ is_active: active }).eq('id', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aq-admin-students'] });
      toast.success('账户状态已更新');
    },
    onError: () => toast.error('更新失败'),
  });

  const filtered = students.filter((s: any) => {
    const matchSearch = !search ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === 'all' ||
      (filter === 'bayan' && s.student_category === 'bayan_center') ||
      (filter === 'external' && s.student_category === 'external');
    return matchSearch && matchFilter;
  });

  return (
    <AppShell title="学员管理">
      {showCreate && (
        <CreateStudentModal
          onClose={() => setShowCreate(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['aq-admin-students'] })}
        />
      )}

      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold" style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}>
            学员管理
          </h1>
          <button onClick={() => setShowCreate(true)} className="btn-gold flex items-center gap-2 px-4 py-2 text-sm">
            <Plus className="h-4 w-4" />
            创建学员
          </button>
        </div>

        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#555' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索学员姓名或邮箱..."
              className="input-dark w-full pl-10 pr-4 py-2.5 text-sm"
              style={{ fontFamily: '"Noto Serif SC", serif' }}
            />
          </div>
          <div className="flex gap-2">
            {(['all', 'bayan', 'external'] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-3 py-2 rounded-lg text-xs font-medium transition-colors"
                style={{
                  background: filter === f ? 'rgba(216,182,108,0.18)' : 'rgba(255,255,255,0.05)',
                  color: filter === f ? '#D8B66C' : '#777',
                  border: `1px solid ${filter === f ? 'rgba(216,182,108,0.4)' : 'transparent'}`,
                }}>
                {f === 'all' ? '全部' : f === 'bayan' ? '百言学员' : '独立学员'}
              </button>
            ))}
          </div>
        </div>

        {/* Count */}
        <p className="text-xs" style={{ color: '#555' }}>
          共 {filtered.length} 位学员
        </p>

        {/* List */}
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="shimmer h-16 rounded-2xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <User className="h-10 w-10 mx-auto mb-3" style={{ color: '#333' }} />
            <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
              {search ? '没有找到匹配的学员' : '暂无学员'}
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((s: any) => (
              <StudentRow
                key={s.id}
                student={s}
                onToggle={(id, active) => toggleMutation.mutate({ id, active })}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
