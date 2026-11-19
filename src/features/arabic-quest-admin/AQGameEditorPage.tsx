import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  Eye,
  EyeOff,
  Save,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { AppShell } from '../../components/layout/AppShell';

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

interface GameItem {
  id: string;
  game_set_id: string;
  sort_order: number;
  front_text: string | null;
  back_text: string | null;
  hint: string | null;
  transliteration: string | null;
  options: string[] | null;
  correct_index: number | null;
  words: string[] | null;
  correct_order: number[] | null;
  sentence_with_blank: string | null;
  blank_answer: string | null;
  audio_url: string | null;
  pair_key: number | null;
  image_url: string | null;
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

// ─── Shared input style ───────────────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  background: '#292B2D',
  border: '1px solid rgba(216,182,108,0.2)',
  borderRadius: 10,
  color: '#fff',
  padding: '10px 14px',
  width: '100%',
  outline: 'none',
  fontSize: 14,
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  color: '#777',
  fontSize: 13,
  display: 'block',
  marginBottom: 6,
};

// ─── Item Form by Game Type ───────────────────────────────────────────────────

interface ItemFormData {
  front_text: string;
  back_text: string;
  hint: string;
  transliteration: string;
  options: string[];
  correct_index: number;
  words: string;
  sentence_with_blank: string;
  blank_answer: string;
  audio_url: string;
  pair_key: number;
}

function getDefaultFormData(): ItemFormData {
  return {
    front_text: '',
    back_text: '',
    hint: '',
    transliteration: '',
    options: ['', '', '', ''],
    correct_index: 0,
    words: '',
    sentence_with_blank: '',
    blank_answer: '',
    audio_url: '',
    pair_key: 1,
  };
}

function itemToFormData(item: GameItem): ItemFormData {
  return {
    front_text: item.front_text || '',
    back_text: item.back_text || '',
    hint: item.hint || '',
    transliteration: item.transliteration || '',
    options: item.options && item.options.length === 4 ? item.options : ['', '', '', ''],
    correct_index: item.correct_index ?? 0,
    words: item.words ? item.words.join(', ') : '',
    sentence_with_blank: item.sentence_with_blank || '',
    blank_answer: item.blank_answer || '',
    audio_url: item.audio_url || '',
    pair_key: item.pair_key ?? 1,
  };
}

function formDataToInsert(form: ItemFormData, gameSetId: string, gameType: GameType, sortOrder: number) {
  const base: Partial<GameItem> & { game_set_id: string; sort_order: number } = {
    game_set_id: gameSetId,
    sort_order: sortOrder,
  };

  switch (gameType) {
    case 'flashcard':
      return { ...base, front_text: form.front_text, back_text: form.back_text, hint: form.hint || null, transliteration: form.transliteration || null };
    case 'multiple_choice':
      return { ...base, front_text: form.front_text, options: form.options, correct_index: form.correct_index, hint: form.hint || null };
    case 'word_order':
      return {
        ...base,
        front_text: form.front_text,
        words: form.words.split(',').map((w) => w.trim()).filter(Boolean),
        hint: form.hint || null,
      };
    case 'fill_blank':
      return { ...base, sentence_with_blank: form.sentence_with_blank, blank_answer: form.blank_answer, hint: form.hint || null };
    case 'listening':
      return { ...base, front_text: form.front_text, back_text: form.back_text, audio_url: form.audio_url || null };
    case 'memory':
      return { ...base, pair_key: form.pair_key, front_text: form.front_text, back_text: form.back_text };
    default:
      return base;
  }
}

interface ItemFormFieldsProps {
  gameType: GameType;
  form: ItemFormData;
  setForm: React.Dispatch<React.SetStateAction<ItemFormData>>;
}

function ItemFormFields({ gameType, form, setForm }: ItemFormFieldsProps) {
  const Field = ({
    label,
    children,
  }: {
    label: string;
    children: React.ReactNode;
  }) => (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );

  switch (gameType) {
    case 'flashcard':
      return (
        <>
          <Field label="النص الأمامي (عربي) *">
            <input style={inputStyle} value={form.front_text} onChange={(e) => setForm((f) => ({ ...f, front_text: e.target.value }))} dir="rtl" placeholder="الكلمة أو الجملة بالعربية" />
          </Field>
          <Field label="النص الخلفي (ترجمة) *">
            <input style={inputStyle} value={form.back_text} onChange={(e) => setForm((f) => ({ ...f, back_text: e.target.value }))} placeholder="الترجمة بالصينية أو الإنجليزية" />
          </Field>
          <Field label="التحويل الصوتي (Transliteration)">
            <input style={inputStyle} value={form.transliteration} onChange={(e) => setForm((f) => ({ ...f, transliteration: e.target.value }))} placeholder="مثال: marhaban" />
          </Field>
          <Field label="تلميح (اختياري)">
            <input style={inputStyle} value={form.hint} onChange={(e) => setForm((f) => ({ ...f, hint: e.target.value }))} placeholder="تلميح للطالب" dir="rtl" />
          </Field>
        </>
      );

    case 'multiple_choice':
      return (
        <>
          <Field label="السؤال (عربي) *">
            <input style={inputStyle} value={form.front_text} onChange={(e) => setForm((f) => ({ ...f, front_text: e.target.value }))} dir="rtl" placeholder="نص السؤال بالعربية" />
          </Field>
          <div>
            <label style={labelStyle}>الخيارات الأربعة *</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {form.options.map((opt, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <input
                      type="radio"
                      name="correct_index"
                      checked={form.correct_index === i}
                      onChange={() => setForm((f) => ({ ...f, correct_index: i }))}
                      style={{ accentColor: '#D8B66C', width: 16, height: 16 }}
                    />
                    <span style={{ color: form.correct_index === i ? '#D8B66C' : '#777', fontSize: 13, minWidth: 55 }}>
                      {form.correct_index === i ? '✓ صحيح' : `خيار ${i + 1}`}
                    </span>
                  </label>
                  <input
                    style={{ ...inputStyle, flex: 1 }}
                    value={opt}
                    onChange={(e) => {
                      const newOpts = [...form.options];
                      newOpts[i] = e.target.value;
                      setForm((f) => ({ ...f, options: newOpts }));
                    }}
                    dir="rtl"
                    placeholder={`الخيار ${i + 1}`}
                  />
                </div>
              ))}
            </div>
          </div>
          <Field label="تلميح (اختياري)">
            <input style={inputStyle} value={form.hint} onChange={(e) => setForm((f) => ({ ...f, hint: e.target.value }))} placeholder="تلميح للطالب" dir="rtl" />
          </Field>
        </>
      );

    case 'word_order':
      return (
        <>
          <Field label="الجملة الصحيحة كاملة *">
            <input style={inputStyle} value={form.front_text} onChange={(e) => setForm((f) => ({ ...f, front_text: e.target.value }))} dir="rtl" placeholder="الجملة العربية الصحيحة" />
          </Field>
          <Field label="الكلمات المبعثرة (مفصولة بفاصلة) *">
            <input
              style={inputStyle}
              value={form.words}
              onChange={(e) => setForm((f) => ({ ...f, words: e.target.value }))}
              dir="rtl"
              placeholder="كلمة1، كلمة2، كلمة3 ..."
            />
            <p style={{ color: '#555', fontSize: 11, margin: '5px 0 0' }}>
              أدخل الكلمات مفصولة بفاصلة - سيتم خلطها تلقائياً للطالب
            </p>
          </Field>
          <Field label="تلميح (اختياري)">
            <input style={inputStyle} value={form.hint} onChange={(e) => setForm((f) => ({ ...f, hint: e.target.value }))} placeholder="تلميح للطالب" dir="rtl" />
          </Field>
        </>
      );

    case 'fill_blank':
      return (
        <>
          <Field label="الجملة مع الفراغ (استخدم ___ للفراغ) *">
            <input
              style={inputStyle}
              value={form.sentence_with_blank}
              onChange={(e) => setForm((f) => ({ ...f, sentence_with_blank: e.target.value }))}
              dir="rtl"
              placeholder="مثال: أنا ___ في المدرسة"
            />
          </Field>
          <Field label="الإجابة الصحيحة *">
            <input style={inputStyle} value={form.blank_answer} onChange={(e) => setForm((f) => ({ ...f, blank_answer: e.target.value }))} dir="rtl" placeholder="الكلمة التي تملأ الفراغ" />
          </Field>
          <Field label="تلميح (اختياري)">
            <input style={inputStyle} value={form.hint} onChange={(e) => setForm((f) => ({ ...f, hint: e.target.value }))} placeholder="تلميح للطالب" dir="rtl" />
          </Field>
        </>
      );

    case 'listening':
      return (
        <>
          <Field label="النص العربي *">
            <input style={inputStyle} value={form.front_text} onChange={(e) => setForm((f) => ({ ...f, front_text: e.target.value }))} dir="rtl" placeholder="النص الذي سيستمع إليه الطالب" />
          </Field>
          <Field label="الإجابة / الترجمة">
            <input style={inputStyle} value={form.back_text} onChange={(e) => setForm((f) => ({ ...f, back_text: e.target.value }))} placeholder="الإجابة أو الترجمة" />
          </Field>
          <Field label="رابط الصوت (URL)">
            <input style={inputStyle} value={form.audio_url} onChange={(e) => setForm((f) => ({ ...f, audio_url: e.target.value }))} placeholder="https://..." type="url" />
          </Field>
        </>
      );

    case 'memory':
      return (
        <>
          <Field label="رقم الزوج (1-20) *">
            <input
              style={inputStyle}
              type="number"
              min={1}
              max={20}
              value={form.pair_key}
              onChange={(e) => setForm((f) => ({ ...f, pair_key: Number(e.target.value) }))}
            />
            <p style={{ color: '#555', fontSize: 11, margin: '5px 0 0' }}>
              البطاقتان اللتان لهما نفس الرقم ستشكلان زوجاً في اللعبة
            </p>
          </Field>
          <Field label="النص الأمامي (عربي) *">
            <input style={inputStyle} value={form.front_text} onChange={(e) => setForm((f) => ({ ...f, front_text: e.target.value }))} dir="rtl" placeholder="الكلمة بالعربية" />
          </Field>
          <Field label="النص الخلفي (صيني) *">
            <input style={inputStyle} value={form.back_text} onChange={(e) => setForm((f) => ({ ...f, back_text: e.target.value }))} placeholder="الترجمة بالصينية" />
          </Field>
        </>
      );

    default:
      return null;
  }
}

// ─── Add / Edit Item Modal ────────────────────────────────────────────────────

interface ItemModalProps {
  gameSet: GameSet;
  item?: GameItem;
  nextSortOrder: number;
  onClose: () => void;
  onSaved: () => void;
}

function ItemModal({ gameSet, item, nextSortOrder, onClose, onSaved }: ItemModalProps) {
  const [form, setForm] = useState<ItemFormData>(item ? itemToFormData(item) : getDefaultFormData());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isEdit = Boolean(item);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Basic validation
    const gt = gameSet.game_type;
    if ((gt === 'flashcard' || gt === 'listening' || gt === 'multiple_choice' || gt === 'word_order' || gt === 'memory') && !form.front_text.trim()) {
      setError('النص الأمامي مطلوب');
      return;
    }
    if (gt === 'fill_blank' && !form.sentence_with_blank.trim()) {
      setError('الجملة مطلوبة');
      return;
    }

    setLoading(true);
    const payload = formDataToInsert(form, gameSet.id, gt, item?.sort_order ?? nextSortOrder);

    let err;
    if (isEdit && item) {
      ({ error: err } = await supabase.from('aq_game_items').update(payload).eq('id', item.id));
    } else {
      ({ error: err } = await supabase.from('aq_game_items').insert(payload));
    }

    setLoading(false);
    if (err) { setError(err.message); return; }
    onSaved();
    onClose();
  };

  const meta = GAME_TYPE_META[gameSet.game_type];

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
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          style={{
            background: '#1a1c1e',
            border: '1px solid rgba(216,182,108,0.15)',
            borderRadius: 20,
            padding: 28,
            width: '100%',
            maxWidth: 540,
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: `${meta.color}18`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <meta.Icon size={16} style={{ color: meta.color }} />
              </div>
              <div>
                <h2 style={{ color: '#D8B66C', fontWeight: 700, fontSize: 17, margin: 0 }}>
                  {isEdit ? 'تعديل عنصر' : 'إضافة عنصر'}
                </h2>
                <p style={{ color: '#777', fontSize: 12, margin: '1px 0 0' }}>{meta.label}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{ color: '#777', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <ItemFormFields gameType={gameSet.game_type} form={form} setForm={setForm} />

            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 8, padding: '10px 14px' }}>
                <AlertCircle size={15} style={{ color: '#f87171', flexShrink: 0 }} />
                <p style={{ color: '#f87171', fontSize: 13, margin: 0 }}>{error}</p>
              </div>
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
                {loading ? 'جارٍ الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إضافة'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Delete Item Confirm ──────────────────────────────────────────────────────

interface DeleteItemConfirmProps {
  item: GameItem;
  onClose: () => void;
  onDeleted: () => void;
}

function DeleteItemConfirm({ item, onClose, onDeleted }: DeleteItemConfirmProps) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    await supabase.from('aq_game_items').delete().eq('id', item.id);
    setLoading(false);
    onDeleted();
    onClose();
  };

  const displayText = item.front_text || item.sentence_with_blank || `عنصر #${item.sort_order}`;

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
          <h2 style={{ color: '#f87171', fontWeight: 700, fontSize: 17, marginBottom: 10 }}>حذف العنصر</h2>
          <p style={{ color: '#aaa', fontSize: 14, marginBottom: 24, lineHeight: 1.6 }} dir="rtl">
            هل أنت متأكد من حذف{' '}
            <span style={{ color: '#fff', fontWeight: 600 }}>"{displayText}"</span>؟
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

// ─── Item Card ────────────────────────────────────────────────────────────────

interface ItemCardProps {
  item: GameItem;
  gameType: GameType;
  index: number;
  total: number;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

function ItemCard({ item, gameType, index, total, onEdit, onDelete, onMoveUp, onMoveDown }: ItemCardProps) {
  const primaryText = item.front_text || item.sentence_with_blank || '—';
  const secondaryText = item.back_text || item.blank_answer || '';

  const renderDetails = () => {
    switch (gameType) {
      case 'multiple_choice':
        return item.options ? (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {item.options.map((opt, i) => (
              <span
                key={i}
                style={{
                  background: i === item.correct_index ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${i === item.correct_index ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.1)'}`,
                  color: i === item.correct_index ? '#34d399' : '#aaa',
                  borderRadius: 6,
                  padding: '2px 8px',
                  fontSize: 12,
                }}
                dir="rtl"
              >
                {opt || `—`}
              </span>
            ))}
          </div>
        ) : null;
      case 'word_order':
        return item.words ? (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {item.words.map((w, i) => (
              <span
                key={i}
                style={{
                  background: 'rgba(216,182,108,0.08)',
                  border: '1px solid rgba(216,182,108,0.2)',
                  color: '#D8B66C',
                  borderRadius: 6,
                  padding: '2px 8px',
                  fontSize: 12,
                }}
                dir="rtl"
              >
                {w}
              </span>
            ))}
          </div>
        ) : null;
      case 'memory':
        return (
          <span
            style={{
              background: 'rgba(251,146,60,0.12)',
              border: '1px solid rgba(251,146,60,0.3)',
              color: '#fb923c',
              borderRadius: 6,
              padding: '2px 8px',
              fontSize: 12,
              marginTop: 6,
              display: 'inline-block',
            }}
          >
            زوج #{item.pair_key}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: index * 0.03 }}
      style={{
        background: '#1a1c1e',
        border: '1px solid rgba(216,182,108,0.1)',
        borderRadius: 14,
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 14,
      }}
    >
      {/* Order badge */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: 'rgba(216,182,108,0.1)',
          border: '1px solid rgba(216,182,108,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color: '#D8B66C',
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        {item.sort_order}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ color: '#fff', fontWeight: 600, fontSize: 15, margin: 0 }} dir="rtl">
          {primaryText}
        </p>
        {secondaryText && (
          <p style={{ color: '#777', fontSize: 13, margin: '3px 0 0' }}>
            {secondaryText}
          </p>
        )}
        {item.hint && (
          <p style={{ color: '#555', fontSize: 12, margin: '3px 0 0' }} dir="rtl">
            💡 {item.hint}
          </p>
        )}
        {item.audio_url && (
          <p style={{ color: '#60a5fa', fontSize: 12, margin: '3px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            🎵 {item.audio_url}
          </p>
        )}
        {renderDetails()}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onMoveUp}
            disabled={index === 0}
            style={{
              background: index === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: index === 0 ? '#333' : '#777',
              borderRadius: 7,
              padding: '5px',
              cursor: index === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <ArrowUp size={13} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onMoveDown}
            disabled={index === total - 1}
            style={{
              background: index === total - 1 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: index === total - 1 ? '#333' : '#777',
              borderRadius: 7,
              padding: '5px',
              cursor: index === total - 1 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <ArrowDown size={13} />
          </motion.button>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onEdit}
            style={{
              background: 'rgba(216,182,108,0.1)',
              border: '1px solid rgba(216,182,108,0.3)',
              color: '#D8B66C',
              borderRadius: 7,
              padding: '5px 7px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Edit2 size={13} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onDelete}
            style={{
              background: 'rgba(248,113,113,0.1)',
              border: '1px solid rgba(248,113,113,0.3)',
              color: '#f87171',
              borderRadius: 7,
              padding: '5px 7px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Trash2 size={13} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Editor Page ─────────────────────────────────────────────────────────

export default function AQGameEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showAddItem, setShowAddItem] = useState(false);
  const [editItem, setEditItem] = useState<GameItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<GameItem | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderChanged, setOrderChanged] = useState(false);

  // Local items state for reorder (synced from server)
  const [localItems, setLocalItems] = useState<GameItem[]>([]);
  const [localItemsInitialized, setLocalItemsInitialized] = useState(false);

  // Fetch game set
  const { data: gameSet, isLoading: loadingSet } = useQuery<GameSet>({
    queryKey: ['aq_game_set', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_sets')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as GameSet;
    },
    enabled: Boolean(id),
  });

  // Fetch game items
  const { data: serverItems = [], isLoading: loadingItems } = useQuery<GameItem[]>({
    queryKey: ['aq_game_items', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_items')
        .select('*')
        .eq('game_set_id', id)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data as GameItem[];
    },
    enabled: Boolean(id),
    onSuccess: (data: GameItem[]) => {
      if (!localItemsInitialized || !orderChanged) {
        setLocalItems(data);
        setLocalItemsInitialized(true);
      }
    },
  } as any);

  // Toggle publish
  const togglePublishMutation = useMutation({
    mutationFn: async () => {
      if (!gameSet) return;
      const { error } = await supabase
        .from('aq_game_sets')
        .update({ is_published: !gameSet.is_published })
        .eq('id', gameSet.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['aq_game_set', id] }),
  });

  // Move item up/down
  const handleMove = (index: number, direction: 'up' | 'down') => {
    const newItems = [...localItems];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= newItems.length) return;
    [newItems[index], newItems[swapIndex]] = [newItems[swapIndex], newItems[index]];
    // Reassign sort_order
    const updated = newItems.map((item, i) => ({ ...item, sort_order: i + 1 }));
    setLocalItems(updated);
    setOrderChanged(true);
  };

  // Save order to DB
  const handleSaveOrder = async () => {
    setSavingOrder(true);
    const updates = localItems.map((item, i) =>
      supabase.from('aq_game_items').update({ sort_order: i + 1 }).eq('id', item.id)
    );
    await Promise.all(updates);
    setSavingOrder(false);
    setOrderChanged(false);
    queryClient.invalidateQueries({ queryKey: ['aq_game_items', id] });
  };

  const nextSortOrder = localItems.length > 0
    ? Math.max(...localItems.map((i) => i.sort_order)) + 1
    : 1;

  const invalidateItems = () => {
    queryClient.invalidateQueries({ queryKey: ['aq_game_items', id] });
    setOrderChanged(false);
    setLocalItemsInitialized(false);
  };

  if (loadingSet) {
    return (
      <AppShell>
        <div style={{ minHeight: '100vh', background: '#111315', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
            style={{
              width: 36,
              height: 36,
              border: '3px solid rgba(216,182,108,0.2)',
              borderTop: '3px solid #D8B66C',
              borderRadius: '50%',
            }}
          />
        </div>
      </AppShell>
    );
  }

  if (!gameSet) {
    return (
      <AppShell>
        <div style={{ minHeight: '100vh', background: '#111315', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
          <AlertCircle size={40} style={{ color: '#f87171' }} />
          <p style={{ color: '#777', fontSize: 16 }}>لم يتم العثور على هذه اللعبة</p>
          <button
            onClick={() => navigate('/admin/aq-games')}
            style={{ background: '#D8B66C', border: 'none', color: '#111', borderRadius: 10, padding: '10px 24px', cursor: 'pointer', fontWeight: 700 }}
          >
            العودة
          </button>
        </div>
      </AppShell>
    );
  }

  const meta = GAME_TYPE_META[gameSet.game_type];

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
        {/* Back + Title row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28, flexWrap: 'wrap' }}>
          <motion.button
            whileHover={{ scale: 1.05, x: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/admin/aq-games')}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#777',
              borderRadius: 10,
              padding: '8px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
            }}
          >
            <ChevronLeft size={16} />
            الألعاب
          </motion.button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: `${meta.color}18`,
                border: `1px solid ${meta.color}40`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <meta.Icon size={20} style={{ color: meta.color }} />
            </div>
            <div>
              <h1 style={{ color: '#fff', fontWeight: 800, fontSize: 20, margin: 0 }} dir="rtl">
                {gameSet.name}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
                <span style={{ color: meta.color, fontSize: 12, fontWeight: 600 }}>{meta.label}</span>
                <span style={{ color: '#555', fontSize: 12 }}>·</span>
                <span style={{ color: '#777', fontSize: 12 }}>المستوى {gameSet.level}</span>
                <span style={{ color: '#555', fontSize: 12 }}>·</span>
                <span style={{ color: '#777', fontSize: 12 }}>{localItems.length} عنصر</span>
              </div>
            </div>
          </div>

          {/* Publish toggle */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => togglePublishMutation.mutate()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: gameSet.is_published ? 'rgba(52,211,153,0.1)' : 'rgba(119,119,119,0.1)',
              border: `1px solid ${gameSet.is_published ? 'rgba(52,211,153,0.4)' : 'rgba(119,119,119,0.3)'}`,
              color: gameSet.is_published ? '#34d399' : '#777',
              borderRadius: 10,
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {gameSet.is_published ? <Eye size={15} /> : <EyeOff size={15} />}
            {gameSet.is_published ? 'منشور' : 'مسودة'}
          </motion.button>
        </div>

        {/* Description */}
        {gameSet.description && (
          <div
            style={{
              background: '#1a1c1e',
              border: '1px solid rgba(216,182,108,0.1)',
              borderRadius: 12,
              padding: '12px 16px',
              marginBottom: 24,
            }}
          >
            <p style={{ color: '#aaa', fontSize: 14, margin: 0 }} dir="rtl">
              {gameSet.description}
            </p>
          </div>
        )}

        {/* Items header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <h2 style={{ color: '#D8B66C', fontWeight: 700, fontSize: 17, margin: 0 }}>
            عناصر اللعبة
          </h2>
          <div style={{ display: 'flex', gap: 10 }}>
            {orderChanged && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleSaveOrder}
                disabled={savingOrder}
                style={{
                  background: 'rgba(52,211,153,0.1)',
                  border: '1px solid rgba(52,211,153,0.4)',
                  color: '#34d399',
                  borderRadius: 10,
                  padding: '9px 18px',
                  cursor: savingOrder ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  opacity: savingOrder ? 0.7 : 1,
                }}
              >
                <Save size={15} />
                {savingOrder ? 'جارٍ الحفظ...' : 'حفظ الترتيب'}
              </motion.button>
            )}
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowAddItem(true)}
              style={{
                background: '#D8B66C',
                border: 'none',
                color: '#111315',
                borderRadius: 10,
                padding: '9px 18px',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Plus size={16} />
              إضافة عنصر
            </motion.button>
          </div>
        </div>

        {/* Items list */}
        {loadingItems ? (
          <div style={{ padding: 50, textAlign: 'center' }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              style={{
                width: 30,
                height: 30,
                border: '3px solid rgba(216,182,108,0.2)',
                borderTop: '3px solid #D8B66C',
                borderRadius: '50%',
                margin: '0 auto',
              }}
            />
          </div>
        ) : localItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              background: '#1a1c1e',
              border: '2px dashed rgba(216,182,108,0.15)',
              borderRadius: 16,
              padding: 50,
              textAlign: 'center',
            }}
          >
            <meta.Icon size={36} style={{ color: '#333', marginBottom: 12 }} />
            <p style={{ color: '#555', fontSize: 15, margin: '0 0 20px' }}>
              لا توجد عناصر بعد. أضف أول عنصر!
            </p>
            <button
              onClick={() => setShowAddItem(true)}
              style={{
                background: 'rgba(216,182,108,0.1)',
                border: '1px solid rgba(216,182,108,0.3)',
                color: '#D8B66C',
                borderRadius: 10,
                padding: '10px 24px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              إضافة عنصر
            </button>
          </motion.div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <AnimatePresence mode="popLayout">
              {localItems.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  gameType={gameSet.game_type}
                  index={index}
                  total={localItems.length}
                  onEdit={() => setEditItem(item)}
                  onDelete={() => setDeleteItem(item)}
                  onMoveUp={() => handleMove(index, 'up')}
                  onMoveDown={() => handleMove(index, 'down')}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAddItem && (
        <ItemModal
          gameSet={gameSet}
          nextSortOrder={nextSortOrder}
          onClose={() => setShowAddItem(false)}
          onSaved={invalidateItems}
        />
      )}
      {editItem && (
        <ItemModal
          gameSet={gameSet}
          item={editItem}
          nextSortOrder={nextSortOrder}
          onClose={() => setEditItem(null)}
          onSaved={invalidateItems}
        />
      )}
      {deleteItem && (
        <DeleteItemConfirm
          item={deleteItem}
          onClose={() => setDeleteItem(null)}
          onDeleted={invalidateItems}
        />
      )}
    </AppShell>
  );
}
