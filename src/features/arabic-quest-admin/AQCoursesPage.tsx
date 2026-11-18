import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen, Plus, Eye, EyeOff, ChevronDown, ChevronUp,
  Layers, FileText, Globe, Lock, Edit3, Trash2,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Course {
  id: string;
  title_zh: string;
  title_ar: string;
  title_en: string;
  description_zh: string | null;
  language_variant: string;
  is_published: boolean;
  is_free: boolean;
  sort_order: number;
  level_count?: number;
  lesson_count?: number;
  enrolled_count?: number;
}

interface CourseLevel {
  id: string;
  course_id: string;
  title_zh: string;
  title_ar: string;
  level_number: number;
  is_published: boolean;
  module_count?: number;
}

// ── Queries ───────────────────────────────────────────────────────────────────

async function fetchCourses(): Promise<Course[]> {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      level_count:course_levels(count),
      enrolled_count:course_enrollments(count)
    `)
    .order('sort_order');
  if (error) throw error;
  return (data ?? []).map((c: any) => ({
    ...c,
    level_count: c.level_count?.[0]?.count ?? 0,
    enrolled_count: c.enrolled_count?.[0]?.count ?? 0,
  }));
}

async function fetchLevels(courseId: string): Promise<CourseLevel[]> {
  const { data, error } = await supabase
    .from('course_levels')
    .select('*, module_count:modules(count)')
    .eq('course_id', courseId)
    .order('level_number');
  if (error) throw error;
  return (data ?? []).map((l: any) => ({
    ...l,
    module_count: l.module_count?.[0]?.count ?? 0,
  }));
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const LANG_LABEL: Record<string, string> = {
  msa: '现代标准阿拉伯语',
  egyptian: '埃及方言',
};

function StatusBadge({ published }: { published: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium"
      style={{
        backgroundColor: published ? 'rgba(216,182,108,0.15)' : 'rgba(119,119,119,0.15)',
        color: published ? '#D8B66C' : '#777777',
      }}
    >
      {published ? <Eye size={11} /> : <EyeOff size={11} />}
      {published ? '已发布' : '草稿'}
    </span>
  );
}

// ── Course Row ────────────────────────────────────────────────────────────────

function CourseRow({ course, onToggle }: { course: Course; onToggle: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const qc = useQueryClient();

  const { data: levels } = useQuery({
    queryKey: ['aq-course-levels', course.id],
    queryFn: () => fetchLevels(course.id),
    enabled: expanded,
  });

  const toggleLevel = useMutation({
    mutationFn: async (level: CourseLevel) => {
      const { error } = await supabase
        .from('course_levels')
        .update({ is_published: !level.is_published })
        .eq('id', level.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['aq-course-levels', course.id] });
      toast.success('级别状态已更新');
    },
    onError: () => toast.error('更新失败'),
  });

  return (
    <div
      className="card-dark mb-3 overflow-hidden"
      style={{ borderColor: 'rgba(216,182,108,0.2)' }}
    >
      {/* Course header */}
      <div className="flex items-center gap-4 p-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: 'rgba(216,182,108,0.12)' }}
        >
          <BookOpen size={22} style={{ color: '#D8B66C' }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-white text-base" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              {course.title_zh}
            </h3>
            <span className="text-xs" style={{ color: '#777' }}>·</span>
            <span className="text-sm" dir="rtl" style={{ color: '#B8B8B8', fontFamily: '"Noto Naskh Arabic", serif' }}>
              {course.title_ar}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs" style={{ color: '#777' }}>
            <span><Globe size={10} className="inline mr-1" />{LANG_LABEL[course.language_variant] ?? course.language_variant}</span>
            <span><Layers size={10} className="inline mr-1" />{course.level_count} 个级别</span>
            {course.is_free
              ? <span style={{ color: '#4ade80' }}>免费</span>
              : <span style={{ color: '#D8B66C' }}><Lock size={10} className="inline mr-1" />订阅</span>
            }
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge published={course.is_published} />

          {/* Toggle publish */}
          <button
            onClick={onToggle}
            className="p-2 rounded-lg transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
            title={course.is_published ? '下架课程' : '发布课程'}
          >
            {course.is_published
              ? <EyeOff size={15} style={{ color: '#777' }} />
              : <Eye size={15} style={{ color: '#D8B66C' }} />
            }
          </button>

          {/* Expand levels */}
          <button
            onClick={() => setExpanded(v => !v)}
            className="p-2 rounded-lg transition-colors"
            style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
          >
            {expanded
              ? <ChevronUp size={15} style={{ color: '#D8B66C' }} />
              : <ChevronDown size={15} style={{ color: '#777' }} />
            }
          </button>
        </div>
      </div>

      {/* Levels list */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t px-4 pb-4 pt-3 space-y-2"
              style={{ borderColor: 'rgba(216,182,108,0.1)' }}>
              <p className="text-xs font-semibold mb-3" style={{ color: '#777' }}>课程级别</p>
              {!levels
                ? <p className="text-sm" style={{ color: '#555' }}>加载中…</p>
                : levels.length === 0
                  ? <p className="text-sm" style={{ color: '#555' }}>暂无级别</p>
                  : levels.map(level => (
                    <div
                      key={level.id}
                      className="flex items-center justify-between p-3 rounded-lg"
                      style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                          style={{ backgroundColor: 'rgba(216,182,108,0.1)', color: '#D8B66C' }}
                        >
                          {level.level_number}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{level.title_zh}</p>
                          <p className="text-xs" style={{ color: '#777' }}>
                            <FileText size={9} className="inline mr-1" />{level.module_count} 个模块
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge published={level.is_published} />
                        <button
                          onClick={() => toggleLevel.mutate(level)}
                          className="p-1.5 rounded-lg transition-colors"
                          style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                        >
                          {level.is_published
                            ? <EyeOff size={13} style={{ color: '#777' }} />
                            : <Eye size={13} style={{ color: '#D8B66C' }} />
                          }
                        </button>
                      </div>
                    </div>
                  ))
              }
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function AQCoursesPage() {
  const qc = useQueryClient();

  const { data: courses, isLoading } = useQuery({
    queryKey: ['aq-courses-admin'],
    queryFn: fetchCourses,
  });

  const toggleCourse = useMutation({
    mutationFn: async (course: Course) => {
      const { error } = await supabase
        .from('courses')
        .update({ is_published: !course.is_published })
        .eq('id', course.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['aq-courses-admin'] });
      toast.success('课程状态已更新');
    },
    onError: () => toast.error('更新失败'),
  });

  const stats = {
    total: courses?.length ?? 0,
    published: courses?.filter(c => c.is_published).length ?? 0,
    enrolled: courses?.reduce((s, c) => s + (c.enrolled_count ?? 0), 0) ?? 0,
  };

  return (
    <AppShell>
      <div className="p-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              课程管理
            </h1>
            <p className="text-sm" style={{ color: '#777' }}>管理阿拉伯语课程、级别和模块</p>
          </div>
          <button
            className="btn-gold flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold"
            onClick={() => toast('课程创建功能即将推出', { icon: '🚧' })}
          >
            <Plus size={16} />
            新建课程
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: '课程总数', value: stats.total, icon: BookOpen },
            { label: '已发布', value: stats.published, icon: Eye },
            { label: '总报名', value: stats.enrolled, icon: Layers },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="card-dark p-4 rounded-xl"
              style={{ borderColor: 'rgba(216,182,108,0.15)' }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'rgba(216,182,108,0.1)' }}
                >
                  <Icon size={18} style={{ color: '#D8B66C' }} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-xs" style={{ color: '#777' }}>{label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Course list */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="card-dark p-4 h-20 animate-pulse rounded-xl"
                style={{ borderColor: 'rgba(216,182,108,0.1)' }} />
            ))}
          </div>
        ) : (courses?.length ?? 0) === 0 ? (
          <div className="text-center py-16">
            <BookOpen size={48} className="mx-auto mb-4" style={{ color: '#333' }} />
            <p className="text-lg font-medium" style={{ color: '#555' }}>暂无课程</p>
            <p className="text-sm mt-1" style={{ color: '#444' }}>
              请先在数据库中运行迁移脚本以加载示例课程
            </p>
          </div>
        ) : (
          <div>
            {courses!.map(course => (
              <CourseRow
                key={course.id}
                course={course}
                onToggle={() => toggleCourse.mutate(course)}
              />
            ))}
          </div>
        )}

        {/* Info box */}
        <div
          className="mt-6 p-4 rounded-xl text-sm"
          style={{ backgroundColor: 'rgba(216,182,108,0.08)', border: '1px solid rgba(216,182,108,0.2)' }}
        >
          <p className="font-semibold mb-1" style={{ color: '#D8B66C' }}>📋 管理说明</p>
          <ul className="space-y-1" style={{ color: '#B8B8B8' }}>
            <li>• 点击眼睛图标可切换课程或级别的发布状态</li>
            <li>• 未发布的内容对学员不可见</li>
            <li>• 展开课程可查看各级别详情</li>
            <li>• 完整的课程内容编辑功能即将推出</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
