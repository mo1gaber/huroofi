import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  CheckSquare,
  AlignLeft,
  PenLine,
  Headphones,
  Grid3X3,
  Plus,
  Edit2,
  Trash2,
  X,
  ChevronDown,
  Eye,
  EyeOff,
  Gamepad2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { AppShell } from '../../components/layout/AppShell';
import { useNavigate } from 'react-router-dom';

// ─── Types ───────────────────────────────────────────────────────────────────

type GameType =
  | 'flashcard'
  | 'multiple_choice'
  | 'word_order'
  | 'fill_blank'
  | 'listening'
  | 'memory';

interface GameSet {
  id: string;
  name: string;
  description: string | null;
  game_type: GameType;
  level: number;
  is_published: boolean;
  play_count: number;
  created_at: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GAME_TYPE_META: Record<
  GameType,
  { label: string; Icon: React.ElementType; color: string }
> = {
  flashcard: { label: 'بطاقات', Icon: BookOpen, color: '#D8B66C' },
  multiple_choice: { label: 'اختيار متعدد', Icon: CheckSquare, color: '#a78bfa' },
  word_order: { label: 'ترتيب كلمات', Icon: AlignLeft, color: '#34d399' },
  fill_blank: { label: 'أكمل الفراغ', Icon: PenLine, color: '#f87171' },
  listening: { label: 'استماع', Icon: Headphones, color: '#60a5fa' },
  memory: { label: 'بطاقات الذاكرة', Icon: Grid3X3, color: '#fb923c' },
};

const LEVELS = [1, 2, 3, 4, 5, 6];

// ─── Create Game Modal ────────────────────────────────────────────────────────

interface CreateGameModalProps {
  onClose: () => void;
  onCreated: () => void;
}

function CreateGameModal({ onClose, onCreated }: CreateGameModalProps) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    game_type: 'flashcard' as GameType,
    level: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('اسم المجموعة مطلوب'); return; }
    setLoading(true);
    const { error: err } = await supabase.from('aq_game_sets').insert({
      name: form.name.trim(),
      description: form.description.trim() || null,
      game_type: form.game_type,
      level: form.level,
      is_published: false,
      play_count: 0,
    });
    setLoading(false);
    if (err) { setError(err.message); return; }
    onCreated();
    onClose();
  };

  const inputStyle: React.CSSProperties = {
    background: '#292B2D',
    border: '1px solid rgba(216,182,108,0.2)',
    borderRadius: 10,
    color: '#fff',
    padding: '10px 14px',
    width: '100%',
    outline: 'none',
    fontSize: 14,
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{ background: 'rgba(0,0,0,0.7)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          style={{
            background: '#1a1c1e',
            border: '1px solid rgba(216,182,108,0.15)',
            borderRadius: 20,
            padding: 28,
            width: '100%',
            maxWidth: 480,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 style={{ color: '#D8B66C', fontWeight: 700, fontSize: 18 }}>
              إنشاء لعبة جديدة
            </h2>
            <button
              onClick={onClose}
              style={{ color: '#777', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ color: '#777', fontSize: 13, display: 'block', marginBottom: 6 }}>
                اسم المجموعة *
              </label>
              <input
                style={inputStyle}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: حروف الهجاء"
                dir="rtl"
              />
            </div>

            <div>
              <label style={{ color: '#777', fontSize: 13, display: 'block', marginBottom: 6 }}>
                الوصف
              </label>
              <textarea
                style={{ ...inputStyle, resize: 'vertical', minHeight: 70 }}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="وصف اختياري للعبة"
                dir="rtl"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ color: '#777', fontSize: 13, display: 'block', marginBottom: 6 }}>
                  نوع اللعبة
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    style={{ ...inputStyle, appearance: 'none', paddingRight: 32 }}
                    value={form.game_type}
                    onChange={(e) => setForm({ ...form, game_type: e.target.value as GameType })}
                    dir="rtl"
                  >
                    {(Object.keys(GAME_TYPE_META) as GameType[]).map((gt) => (
                      <option key={gt} value={gt} style={{ background: '#292B2D' }}>
                        {GAME_TYPE_META[gt].label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#777', pointerEvents: 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ color: '#777', fontSize: 13, display: 'block', marginBottom: 6 }}>
                  المستوى
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    style={{ ...inputStyle, appearance: 'none', paddingRight: 32 }}
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l} style={{ background: '#292B2D' }}>
                        المستوى {l}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#777', pointerEvents: 'none' }}
                  />
                </div>
              </div>
            </div>

            {error && (
              <p style={{ color: '#f87171', fontSize: 13, margin: 0 }}>{error}</p>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'none',
                  border: '1px solid rgba(216,182,108,0.4)',
                  color: '#D8B66C',
                  borderRadius: 10,
                  padding: '9px 20px',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  background: '#D8B66C',
                  border: 'none',
                  color: '#111315',
                  borderRadius: 10,
                  padding: '9px 24px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontWeight: 700,
                  fontSize: 14,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? 'جارٍ الإنشاء...' : 'إنشاء'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

interface DeleteConfirmProps {
  game: GameSet;
  onClose: () => void;
  onDeleted: () => void;
}

function DeleteConfirmModal({ game, onClose, onDeleted }: DeleteConfirmProps) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    await supabase.from('aq_game_sets').delete().eq('id', game.id);
    setLoading(false);
    onDeleted();
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{ background: 'rgba(0,0,0,0.75)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          style={{
            background: '#1a1c1e',
            border: '1px solid rgba(248,113,113,0.3)',
            borderRadius: 20,
            padding: 28,
            width: '100%',
            maxWidth: 380,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h2 style={{ color: '#f87171', fontWeight: 700, fontSize: 17, marginBottom: 10 }}>
            حذف اللعبة
          </h2>
          <p style={{ color: '#aaa', fontSize: 14, marginBottom: 24, lineHeight: 1.6 }} dir="rtl">
            هل أنت متأكد من حذف <span style={{ color: '#fff', fontWeight: 600 }}>"{game.name}"</span>؟
            سيتم حذف جميع العناصر المرتبطة بها.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: '1px solid rgba(216,182,108,0.4)',
                color: '#D8B66C',
                borderRadius: 10,
                padding: '9px 20px',
                cursor: 'pointer',
                fontSize: 14,
              }}
            >
              إلغاء
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              style={{
                background: '#f87171',
                border: 'none',
                color: '#111',
                borderRadius: 10,
                padding: '9px 20px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: 700,
                fontSize: 14,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? 'جارٍ الحذف...' : 'حذف'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Game Row ─────────────────────────────────────────────────────────────────

interface GameRowProps {
  game: GameSet;
  onEdit: (g: GameSet) => void;
  onDelete: (g: GameSet) => void;
  onTogglePublish: (g: GameSet) => void;
  index: number;
}

function GameRow({ game, onEdit, onDelete, onTogglePublish, index }: GameRowProps) {
  const meta = GAME_TYPE_META[game.game_type];
  const { Icon } = meta;

  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
    >
      {/* Name */}
      <td style={{ padding: '14px 16px' }}>
        <span style={{ color: '#fff', fontWeight: 600, fontSize: 15 }} dir="rtl">
          {game.name}
        </span>
        {game.description && (
          <p style={{ color: '#777', fontSize: 12, margin: '2px 0 0', maxWidth: 260 }} dir="rtl">
            {game.description}
          </p>
        )}
      </td>

      {/* Type */}
      <td style={{ padding: '14px 16px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            background: `${meta.color}18`,
            border: `1px solid ${meta.color}40`,
            borderRadius: 8,
            padding: '5px 10px',
          }}
        >
          <Icon size={14} style={{ color: meta.color }} />
          <span style={{ color: meta.color, fontSize: 13, fontWeight: 600 }} dir="rtl">
            {meta.label}
          </span>
        </div>
      </td>

      {/* Level */}
      <td style={{ padding: '14px 16px' }}>
        <span
          style={{
            background: 'rgba(216,182,108,0.12)',
            border: '1px solid rgba(216,182,108,0.3)',
            color: '#D8B66C',
            borderRadius: 6,
            padding: '3px 10px',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {game.level}
        </span>
      </td>

      {/* Published */}
      <td style={{ padding: '14px 16px' }}>
        <button
          onClick={() => onTogglePublish(game)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: game.is_published ? 'rgba(52,211,153,0.12)' : 'rgba(119,119,119,0.12)',
            border: `1px solid ${game.is_published ? 'rgba(52,211,153,0.4)' : 'rgba(119,119,119,0.3)'}`,
            borderRadius: 20,
            padding: '5px 12px',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          {game.is_published
            ? <Eye size={13} style={{ color: '#34d399' }} />
            : <EyeOff size={13} style={{ color: '#777' }} />}
          <span style={{ color: game.is_published ? '#34d399' : '#777', fontSize: 12, fontWeight: 600 }}>
            {game.is_published ? 'منشور' : 'مسودة'}
          </span>
        </button>
      </td>

      {/* Play count */}
      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
        <span style={{ color: '#aaa', fontSize: 14 }}>{game.play_count.toLocaleString()}</span>
      </td>

      {/* Actions */}
      <td style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onEdit(game)}
            style={{
              background: 'rgba(216,182,108,0.1)',
              border: '1px solid rgba(216,182,108,0.3)',
              color: '#D8B66C',
              borderRadius: 8,
              padding: '7px 10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Edit2 size={15} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onDelete(game)}
            style={{
              background: 'rgba(248,113,113,0.1)',
              border: '1px solid rgba(248,113,113,0.3)',
              color: '#f87171',
              borderRadius: 8,
              padding: '7px 10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Trash2 size={15} />
          </motion.button>
        </div>
      </td>
    </motion.tr>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AQGamesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GameSet | null>(null);
  const [filterType, setFilterType] = useState<GameType | 'all'>('all');
  const [filterLevel, setFilterLevel] = useState<number | 'all'>('all');

  const { data: games = [], isLoading } = useQuery<GameSet[]>({
    queryKey: ['aq_game_sets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_sets')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as GameSet[];
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async (game: GameSet) => {
      const { error } = await supabase
        .from('aq_game_sets')
        .update({ is_published: !game.is_published })
        .eq('id', game.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['aq_game_sets'] }),
  });

  const filtered = games.filter((g) => {
    if (filterType !== 'all' && g.game_type !== filterType) return false;
    if (filterLevel !== 'all' && g.level !== filterLevel) return false;
    return true;
  });

  const selectStyle: React.CSSProperties = {
    background: '#292B2D',
    border: '1px solid rgba(216,182,108,0.2)',
    borderRadius: 10,
    color: '#fff',
    padding: '8px 32px 8px 12px',
    fontSize: 14,
    outline: 'none',
    appearance: 'none',
    cursor: 'pointer',
  };

  return (
    <AppShell>
      <div
        style={{
          minHeight: '100vh',
          background: '#111315',
          padding: '32px 24px',
          fontFamily: 'inherit',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                background: 'rgba(216,182,108,0.12)',
                border: '1px solid rgba(216,182,108,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Gamepad2 size={22} style={{ color: '#D8B66C' }} />
            </div>
            <div>
              <h1 style={{ color: '#fff', fontWeight: 800, fontSize: 22, margin: 0 }}>
                إدارة الألعاب
              </h1>
              <p style={{ color: '#777', fontSize: 13, margin: '2px 0 0' }}>
                {games.length} مجموعة لعبة
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowCreate(true)}
            style={{
              background: '#D8B66C',
              border: 'none',
              color: '#111315',
              borderRadius: 12,
              padding: '10px 20px',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Plus size={18} />
            إنشاء لعبة
          </motion.button>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <select
              style={selectStyle}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as GameType | 'all')}
              dir="rtl"
            >
              <option value="all" style={{ background: '#292B2D' }}>كل الأنواع</option>
              {(Object.keys(GAME_TYPE_META) as GameType[]).map((gt) => (
                <option key={gt} value={gt} style={{ background: '#292B2D' }}>
                  {GAME_TYPE_META[gt].label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#777', pointerEvents: 'none' }} />
          </div>

          <div style={{ position: 'relative' }}>
            <select
              style={selectStyle}
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            >
              <option value="all" style={{ background: '#292B2D' }}>كل المستويات</option>
              {LEVELS.map((l) => (
                <option key={l} value={l} style={{ background: '#292B2D' }}>المستوى {l}</option>
              ))}
            </select>
            <ChevronDown size={13} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#777', pointerEvents: 'none' }} />
          </div>

          {(filterType !== 'all' || filterLevel !== 'all') && (
            <button
              onClick={() => { setFilterType('all'); setFilterLevel('all'); }}
              style={{
                background: 'none',
                border: '1px solid rgba(248,113,113,0.3)',
                color: '#f87171',
                borderRadius: 10,
                padding: '8px 14px',
                cursor: 'pointer',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <X size={13} />
              مسح الفلتر
            </button>
          )}
        </div>

        {/* Table */}
        <div
          style={{
            background: '#1a1c1e',
            border: '1px solid rgba(216,182,108,0.1)',
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <div style={{ padding: 60, textAlign: 'center' }}>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                style={{
                  width: 32,
                  height: 32,
                  border: '3px solid rgba(216,182,108,0.2)',
                  borderTop: '3px solid #D8B66C',
                  borderRadius: '50%',
                  margin: '0 auto',
                }}
              />
              <p style={{ color: '#777', marginTop: 16, fontSize: 14 }}>جارٍ التحميل...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center' }}>
              <Gamepad2 size={40} style={{ color: '#333', marginBottom: 12 }} />
              <p style={{ color: '#555', fontSize: 15 }}>
                {games.length === 0 ? 'لا توجد ألعاب بعد. أنشئ أول لعبة!' : 'لا توجد نتائج للفلتر المحدد.'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    {['الاسم', 'النوع', 'المستوى', 'الحالة', 'عدد اللعب', 'الإجراءات'].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: '14px 16px',
                          textAlign: 'right',
                          color: '#777',
                          fontWeight: 600,
                          fontSize: 12,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          whiteSpace: 'nowrap',
                        }}
                        dir="rtl"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((game, i) => (
                    <GameRow
                      key={game.id}
                      game={game}
                      index={i}
                      onEdit={(g) => navigate(`/admin/aq-games/${g.id}`)}
                      onDelete={(g) => setDeleteTarget(g)}
                      onTogglePublish={(g) => togglePublishMutation.mutate(g)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary cards */}
        {games.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginTop: 24 }}>
            {(Object.keys(GAME_TYPE_META) as GameType[]).map((gt) => {
              const count = games.filter((g) => g.game_type === gt).length;
              if (count === 0) return null;
              const { Icon, label, color } = GAME_TYPE_META[gt];
              return (
                <motion.div
                  key={gt}
                  whileHover={{ y: -2 }}
                  style={{
                    background: '#1a1c1e',
                    border: '1px solid rgba(216,182,108,0.1)',
                    borderRadius: 14,
                    padding: '16px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer',
                  }}
                  onClick={() => setFilterType(gt)}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: `${color}18`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={18} style={{ color }} />
                  </div>
                  <div>
                    <p style={{ color: '#777', fontSize: 11, margin: '0 0 2px' }} dir="rtl">{label}</p>
                    <p style={{ color: '#fff', fontWeight: 700, fontSize: 20, margin: 0 }}>{count}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreate && (
        <CreateGameModal
          onClose={() => setShowCreate(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ['aq_game_sets'] })}
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          game={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => queryClient.invalidateQueries({ queryKey: ['aq_game_sets'] })}
        />
      )}
    </AppShell>
  );
}
