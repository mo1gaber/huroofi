import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Trophy, RotateCcw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StudentShell } from '../../components/layout/StudentShell';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GameItem {
  id: string;
  sort_order: number;
  front_text: string;
  options: string[];
  correct_index: number;
}

type AnswerState = 'idle' | 'correct' | 'wrong';

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

export default function MultipleChoiceGame() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);
  const [scoreAnim, setScoreAnim] = useState(false);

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
    queryKey: ['aq_game_items_mc', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_items')
        .select('id, sort_order, front_text, options, correct_index')
        .eq('game_set_id', setId!)
        .order('sort_order');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!setId,
  });

  const current = items[index];
  const progress = items.length > 0 ? ((index + 1) / items.length) * 100 : 0;

  const handleAnswer = (optionIndex: number) => {
    if (answerState !== 'idle') return;

    setSelectedIndex(optionIndex);
    const isCorrect = optionIndex === current.correct_index;

    if (isCorrect) {
      setAnswerState('correct');
      setScore((s) => s + 1);
      setScoreAnim(true);
      setTimeout(() => setScoreAnim(false), 600);
    } else {
      setAnswerState('wrong');
    }

    setTimeout(() => {
      setAnswerState('idle');
      setSelectedIndex(null);
      if (index + 1 >= items.length) {
        setDone(true);
        if (!sessionSaved) {
          setSessionSaved(true);
          const finalScore = isCorrect ? score + 1 : score;
          saveSession({
            gameSetId: setId!,
            score: finalScore,
            total: items.length,
            xpEarned: finalScore * 15,
          });
        }
      } else {
        setIndex((i) => i + 1);
      }
    }, 1200);
  };

  if (isLoading) return <StudentShell><LoadingSpinner /></StudentShell>;

  if (done) {
    return (
      <StudentShell>
        <EndScreen
          score={score}
          total={items.length}
          xp={score * 15}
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

  return (
    <StudentShell>
      <div
        style={{
          background: '#111315',
          minHeight: '100vh',
          padding: '0 0 40px',
        }}
      >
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
          <span
            style={{ color: '#fff', fontWeight: 600, flex: 1, textAlign: 'center' }}
          >
            {gameSet?.name ?? 'Quiz'}
          </span>
          {/* Score badge */}
          <motion.span
            animate={scoreAnim ? { scale: [1, 1.4, 1] } : {}}
            transition={{ duration: 0.5 }}
            style={{
              color: '#D8B66C',
              fontWeight: 700,
              fontSize: 15,
              minWidth: 40,
              textAlign: 'right',
            }}
          >
            {score} ✓
          </motion.span>
        </div>

        {/* Progress bar */}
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
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: 4,
            }}
          >
            <span style={{ color: '#555', fontSize: 11 }}>
              {index + 1} / {items.length}
            </span>
          </div>
        </div>

        {/* Question */}
        <div
          style={{
            maxWidth: 448,
            margin: '0 auto',
            padding: '0 16px',
          }}
        >
          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                {/* Arabic question */}
                <div
                  style={{
                    background: '#1a1c1e',
                    borderRadius: 20,
                    padding: 28,
                    textAlign: 'center',
                    marginBottom: 24,
                    border: '1px solid #2a2c2e',
                  }}
                >
                  <span
                    style={{
                      color: '#777',
                      fontSize: 11,
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      display: 'block',
                      marginBottom: 12,
                    }}
                  >
                    What does this mean?
                  </span>
                  <span
                    style={{
                      color: '#D8B66C',
                      fontSize: 44,
                      fontFamily: '"Noto Naskh Arabic", serif',
                      direction: 'rtl',
                      lineHeight: 1.5,
                    }}
                  >
                    {current.front_text}
                  </span>
                </div>

                {/* Options */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(current.options ?? []).map((option, oi) => {
                    const isSelected = selectedIndex === oi;
                    const isCorrect = oi === current.correct_index;

                    let bg = '#1a1c1e';
                    let borderColor = '#2a2c2e';
                    let textColor = '#fff';

                    if (answerState !== 'idle' && isCorrect) {
                      bg = '#4ade8022';
                      borderColor = '#4ade80';
                      textColor = '#4ade80';
                    } else if (answerState !== 'idle' && isSelected && !isCorrect) {
                      bg = '#ff6b6b22';
                      borderColor = '#ff6b6b';
                      textColor = '#ff6b6b';
                    }

                    return (
                      <motion.button
                        key={oi}
                        whileTap={answerState === 'idle' ? { scale: 0.97 } : {}}
                        animate={
                          answerState !== 'idle' && isSelected && !isCorrect
                            ? { x: [0, -6, 6, -4, 4, 0] }
                            : {}
                        }
                        transition={{ duration: 0.4 }}
                        onClick={() => handleAnswer(oi)}
                        style={{
                          background: bg,
                          border: `1.5px solid ${borderColor}`,
                          borderRadius: 14,
                          padding: '14px 20px',
                          color: textColor,
                          fontSize: 15,
                          fontWeight: 500,
                          cursor: answerState === 'idle' ? 'pointer' : 'default',
                          textAlign: 'left',
                          fontFamily: '"Noto Serif SC", serif',
                          transition: 'background 0.2s, border-color 0.2s, color 0.2s',
                        }}
                      >
                        <span
                          style={{
                            color: '#555',
                            fontSize: 12,
                            marginRight: 10,
                            fontFamily: 'sans-serif',
                          }}
                        >
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        {option}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </StudentShell>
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
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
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
          Quiz Complete!
        </h2>
        <p style={{ color: '#777', fontSize: 14, margin: '8px 0 32px' }}>
          {pct >= 80 ? '🎉 Excellent work!' : pct >= 50 ? '👍 Good effort!' : '💪 Keep practising!'}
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
          <div style={{ marginBottom: 16 }}>
            <div style={{ color: '#777', fontSize: 13, marginBottom: 8 }}>Score</div>
            <div style={{ color: '#D8B66C', fontSize: 40, fontWeight: 800 }}>
              {pct}%
            </div>
            <div style={{ color: '#555', fontSize: 13 }}>
              {score} / {total} correct
            </div>
          </div>
          <div
            style={{
              borderTop: '1px solid #2a2c2e',
              paddingTop: 16,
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
            Try Again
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
