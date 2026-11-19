import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Trophy, RotateCcw, Check, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StudentShell } from '../../components/layout/StudentShell';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GameItem {
  id: string;
  sort_order: number;
  back_text: string;
  words: string[];
  correct_order: string[];
}

type CheckState = 'idle' | 'correct' | 'wrong';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function saveSession(params: {
  gameSetId: string;
  score: number;
  total: number;
  xpEarned: number;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('aq_game_sessions').insert({
    student_id: user.id,
    game_set_id: params.gameSetId,
    score: params.score,
    total: params.total,
    completed: true,
    xp_earned: params.xpEarned,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function WordOrderGame() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);

  const { data: gameSet } = useQuery<{ name: string }>({
    queryKey: ['aq_game_set', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_sets')
        .select('name')
        .eq('id', setId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!setId,
  });

  const { data: items = [], isLoading } = useQuery<GameItem[]>({
    queryKey: ['aq_game_items_wo', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_items')
        .select('id, sort_order, back_text, words, correct_order')
        .eq('game_set_id', setId!)
        .order('sort_order');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!setId,
  });

  if (isLoading) return <StudentShell><LoadingSpinner /></StudentShell>;

  if (done) {
    return (
      <StudentShell>
        <EndScreen
          score={score}
          total={items.length}
          xp={score * 20}
          onReplay={() => {
            setIndex(0);
            setScore(0);
            setDone(false);
            setSessionSaved(false);
          }}
          onBack={() => navigate('/student/games')}
        />
      </StudentShell>
    );
  }

  const current = items[index];
  const progress = items.length > 0 ? ((index + 1) / items.length) * 100 : 0;

  const handleNext = (wasCorrect: boolean) => {
    const newScore = wasCorrect ? score + 1 : score;
    if (wasCorrect) setScore((s) => s + 1);
    if (index + 1 >= items.length) {
      setDone(true);
      if (!sessionSaved) {
        setSessionSaved(true);
        saveSession({
          gameSetId: setId!,
          score: newScore,
          total: items.length,
          xpEarned: newScore * 20,
        });
      }
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <StudentShell>
      <div style={{ background: '#111315', minHeight: '100vh', padding: '0 0 40px' }}>
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '16px 16px 8px',
            maxWidth: 448,
            margin: '0 auto',
          }}
        >
          <button
            onClick={() => navigate('/student/games')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#777',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <ChevronLeft size={22} />
          </button>
          <span style={{ color: '#fff', fontWeight: 600, flex: 1, textAlign: 'center' }}>
            {gameSet?.name ?? 'Word Order'}
          </span>
          <span style={{ color: '#D8B66C', fontWeight: 700, fontSize: 14 }}>
            {score} ✓
          </span>
        </div>

        {/* Progress */}
        <div style={{ maxWidth: 448, margin: '0 auto', padding: '0 16px 20px' }}>
          <div
            style={{
              height: 4,
              background: '#2a2c2e',
              borderRadius: 4,
              overflow: 'hidden',
            }}
          >
            <motion.div
              animate={{ width: `${progress}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              style={{ height: '100%', background: '#D8B66C', borderRadius: 4 }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <span style={{ color: '#555', fontSize: 11 }}>
              {index + 1} / {items.length}
            </span>
          </div>
        </div>

        {/* Question */}
        <div style={{ maxWidth: 448, margin: '0 auto', padding: '0 16px' }}>
          <AnimatePresence mode="wait">
            {current && (
              <QuestionCard
                key={current.id}
                item={current}
                onNext={handleNext}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </StudentShell>
  );
}

// ─── QuestionCard ─────────────────────────────────────────────────────────────

function QuestionCard({
  item,
  onNext,
}: {
  item: GameItem;
  onNext: (correct: boolean) => void;
}) {
  const shuffled = useMemo(() => shuffle(item.words ?? []), [item.id]);
  const [answerSlots, setAnswerSlots] = useState<string[]>([]);
  const [pool, setPool] = useState<string[]>(shuffled);
  const [checkState, setCheckState] = useState<CheckState>('idle');

  const moveToAnswer = (word: string, poolIndex: number) => {
    if (checkState !== 'idle') return;
    setPool((p) => p.filter((_, i) => i !== poolIndex));
    setAnswerSlots((a) => [...a, word]);
  };

  const moveToPool = (word: string, answerIndex: number) => {
    if (checkState !== 'idle') return;
    setAnswerSlots((a) => a.filter((_, i) => i !== answerIndex));
    setPool((p) => [...p, word]);
  };

  const handleCheck = () => {
    const correct =
      JSON.stringify(answerSlots) === JSON.stringify(item.correct_order);
    setCheckState(correct ? 'correct' : 'wrong');
    if (correct) {
      setTimeout(() => onNext(true), 900);
    }
  };

  const handleRetry = () => {
    setPool(shuffled);
    setAnswerSlots([]);
    setCheckState('idle');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Hint (Chinese meaning) */}
      <div
        style={{
          background: '#1a1c1e',
          borderRadius: 14,
          padding: '12px 16px',
          marginBottom: 16,
          border: '1px solid #2a2c2e',
        }}
      >
        <span style={{ color: '#777', fontSize: 11, display: 'block', marginBottom: 4 }}>
          Arrange the Arabic words to form:
        </span>
        <span
          style={{
            color: '#D8B66C',
            fontSize: 18,
            fontFamily: '"Noto Serif SC", serif',
          }}
        >
          {item.back_text}
        </span>
      </div>

      {/* Answer area */}
      <motion.div
        animate={
          checkState === 'correct'
            ? { borderColor: '#4ade80' }
            : checkState === 'wrong'
            ? { borderColor: '#ff6b6b', x: [0, -6, 6, -4, 4, 0] }
            : { borderColor: '#2a2c2e' }
        }
        transition={{ duration: 0.4 }}
        style={{
          minHeight: 72,
          background: '#1a1c1e',
          borderRadius: 14,
          border: '2px dashed #2a2c2e',
          padding: 12,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          marginBottom: 20,
          direction: 'rtl',
        }}
      >
        {answerSlots.length === 0 && (
          <span style={{ color: '#444', fontSize: 13 }}>Tap words below…</span>
        )}
        {answerSlots.map((w, i) => (
          <motion.button
            key={`ans-${i}`}
            layout
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={() => moveToPool(w, i)}
            style={{
              background: checkState === 'correct' ? '#4ade8022' : '#D8B66C22',
              border: `1.5px solid ${checkState === 'correct' ? '#4ade80' : '#D8B66C'}`,
              borderRadius: 10,
              padding: '8px 14px',
              color: checkState === 'correct' ? '#4ade80' : '#D8B66C',
              fontSize: 18,
              fontFamily: '"Noto Naskh Arabic", serif',
              cursor: 'pointer',
              direction: 'rtl',
            }}
          >
            {w}
          </motion.button>
        ))}
      </motion.div>

      {/* Word pool */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          justifyContent: 'center',
          direction: 'rtl',
          marginBottom: 24,
        }}
      >
        {pool.map((w, i) => (
          <motion.button
            key={`pool-${i}`}
            layout
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => moveToAnswer(w, i)}
            style={{
              background: '#1a1c1e',
              border: '1.5px solid #333',
              borderRadius: 10,
              padding: '8px 14px',
              color: '#fff',
              fontSize: 18,
              fontFamily: '"Noto Naskh Arabic", serif',
              cursor: 'pointer',
              direction: 'rtl',
            }}
          >
            {w}
          </motion.button>
        ))}
      </div>

      {/* Action buttons */}
      {checkState === 'wrong' ? (
        <div style={{ display: 'flex', gap: 12 }}>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={handleRetry}
            style={{
              flex: 1,
              padding: '14px 0',
              borderRadius: 14,
              border: '1px solid #ff6b6b44',
              background: '#ff6b6b22',
              color: '#ff6b6b',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <RotateCcw size={15} />
            Try Again
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => onNext(false)}
            style={{
              flex: 1,
              padding: '14px 0',
              borderRadius: 14,
              border: '1px solid #333',
              background: 'transparent',
              color: '#777',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Skip
          </motion.button>
        </div>
      ) : (
        <motion.button
          whileTap={answerSlots.length > 0 ? { scale: 0.96 } : {}}
          onClick={answerSlots.length > 0 ? handleCheck : undefined}
          animate={
            checkState === 'correct'
              ? { background: ['#D8B66C', '#4ade80', '#4ade80'] }
              : {}
          }
          style={{
            width: '100%',
            padding: '14px 0',
            borderRadius: 14,
            border: 'none',
            background:
              checkState === 'correct'
                ? '#4ade80'
                : answerSlots.length > 0
                ? '#D8B66C'
                : '#2a2c2e',
            color: answerSlots.length > 0 ? '#111315' : '#555',
            fontWeight: 700,
            fontSize: 16,
            cursor: answerSlots.length > 0 ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {checkState === 'correct' ? (
            <>
              <Check size={18} /> Correct!
            </>
          ) : (
            'Check Answer'
          )}
        </motion.button>
      )}
    </motion.div>
  );
}

// ─── EndScreen ────────────────────────────────────────────────────────────────

function EndScreen({
  score,
  total,
  xp,
  onReplay,
  onBack,
}: {
  score: number;
  total: number;
  xp: number;
  onReplay: () => void;
  onBack: () => void;
}) {
  return (
    <div
      style={{
        background: '#111315',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        maxWidth: 448,
        margin: '0 auto',
      }}
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200 }}
        style={{ textAlign: 'center', width: '100%' }}
      >
        <Trophy size={56} color="#D8B66C" style={{ marginBottom: 16 }} />
        <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 700, margin: 0 }}>
          Finished!
        </h2>
        <p style={{ color: '#777', fontSize: 14, margin: '8px 0 32px' }}>
          Word Order complete
        </p>
        <div
          style={{
            background: '#1a1c1e',
            borderRadius: 20,
            padding: 24,
            border: '1px solid #2a2c2e',
            marginBottom: 32,
          }}
        >
          <div style={{ color: '#D8B66C', fontSize: 40, fontWeight: 800 }}>
            {total > 0 ? Math.round((score / total) * 100) : 0}%
          </div>
          <div style={{ color: '#555', fontSize: 13 }}>
            {score} / {total} correct
          </div>
          <div
            style={{
              borderTop: '1px solid #2a2c2e',
              paddingTop: 16,
              marginTop: 16,
              color: '#D8B66C',
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            +{xp} XP 🌟
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onReplay}
            style={{
              flex: 1,
              padding: '14px 0',
              borderRadius: 14,
              border: '1px solid #333',
              background: 'transparent',
              color: '#fff',
              fontWeight: 600,
              fontSize: 15,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <RotateCcw size={16} />
            Replay
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onBack}
            style={{
              flex: 1,
              padding: '14px 0',
              borderRadius: 14,
              border: 'none',
              background: '#D8B66C',
              color: '#111315',
              fontWeight: 700,
              fontSize: 15,
              cursor: 'pointer',
            }}
          >
            All Games
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div
      style={{
        background: '#111315',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        style={{
          width: 36,
          height: 36,
          border: '3px solid #333',
          borderTopColor: '#D8B66C',
          borderRadius: '50%',
        }}
      />
    </div>
  );
}
