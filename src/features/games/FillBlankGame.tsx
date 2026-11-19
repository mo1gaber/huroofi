import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Trophy, RotateCcw, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StudentShell } from '../../components/layout/StudentShell';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GameItem {
  id: string;
  sort_order: number;
  sentence_with_blank: string;
  blank_answer: string;
}

type CheckState = 'idle' | 'correct' | 'wrong';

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

// ─── Render sentence with blank replaced by input ─────────────────────────────

function SentenceWithInput({
  sentence,
  value,
  onChange,
  checkState,
  disabled,
}: {
  sentence: string;
  value: string;
  onChange: (v: string) => void;
  checkState: CheckState;
  disabled: boolean;
}) {
  const parts = sentence.split('___');

  const inputBorderColor =
    checkState === 'correct'
      ? '#4ade80'
      : checkState === 'wrong'
      ? '#ff6b6b'
      : '#D8B66C';

  return (
    <div
      style={{
        fontSize: 26,
        fontFamily: '"Noto Naskh Arabic", serif',
        direction: 'rtl',
        textAlign: 'center',
        lineHeight: 2.2,
        color: '#fff',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
      }}
    >
      {parts.map((part, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span>{part}</span>
          {i < parts.length - 1 && (
            <motion.input
              animate={checkState === 'wrong' ? { x: [0, -5, 5, -3, 3, 0] } : {}}
              transition={{ duration: 0.4 }}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              disabled={disabled}
              dir="rtl"
              style={{
                background: '#111315',
                border: `2px solid ${inputBorderColor}`,
                borderRadius: 8,
                color: '#fff',
                fontSize: 22,
                fontFamily: '"Noto Naskh Arabic", serif',
                padding: '4px 10px',
                width: 120,
                textAlign: 'center',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FillBlankGame() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();

  const [index, setIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [checkState, setCheckState] = useState<CheckState>('idle');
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
    queryKey: ['aq_game_items_fb', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_items')
        .select('id, sort_order, sentence_with_blank, blank_answer')
        .eq('game_set_id', setId!)
        .order('sort_order');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!setId,
  });

  const current = items[index];
  const progress = items.length > 0 ? ((index + 1) / items.length) * 100 : 0;

  const handleCheck = () => {
    if (!current || checkState !== 'idle') return;
    const isCorrect =
      inputValue.trim().toLowerCase() === current.blank_answer.trim().toLowerCase();
    setCheckState(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) setScore((s) => s + 1);
  };

  const handleNext = () => {
    const finalScore = checkState === 'correct' ? score : score;
    setCheckState('idle');
    setInputValue('');
    if (index + 1 >= items.length) {
      setDone(true);
      if (!sessionSaved) {
        setSessionSaved(true);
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
            setCheckState('idle');
            setInputValue('');
          }}
          onBack={() => navigate('/student/games')}
        />
      </StudentShell>
    );
  }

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
          <span
            style={{ color: '#fff', fontWeight: 600, flex: 1, textAlign: 'center' }}
          >
            {gameSet?.name ?? 'Fill in the Blank'}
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

        {/* Content */}
        <div style={{ maxWidth: 448, margin: '0 auto', padding: '0 16px' }}>
          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                {/* Instruction */}
                <p style={{ color: '#777', fontSize: 13, textAlign: 'center', marginBottom: 24 }}>
                  Fill in the missing Arabic word
                </p>

                {/* Sentence */}
                <div
                  style={{
                    background: '#1a1c1e',
                    borderRadius: 20,
                    padding: 28,
                    marginBottom: 24,
                    border: '1px solid #2a2c2e',
                  }}
                >
                  <SentenceWithInput
                    sentence={current.sentence_with_blank}
                    value={inputValue}
                    onChange={setInputValue}
                    checkState={checkState}
                    disabled={checkState !== 'idle'}
                  />
                </div>

                {/* Feedback */}
                <AnimatePresence>
                  {checkState === 'wrong' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{
                        background: '#ff6b6b15',
                        border: '1px solid #ff6b6b44',
                        borderRadius: 12,
                        padding: '12px 16px',
                        marginBottom: 16,
                      }}
                    >
                      <span style={{ color: '#ff6b6b', fontSize: 13 }}>
                        Correct answer:{' '}
                        <strong
                          style={{
                            fontFamily: '"Noto Naskh Arabic", serif',
                            fontSize: 18,
                            direction: 'rtl',
                            display: 'inline-block',
                          }}
                        >
                          {current.blank_answer}
                        </strong>
                      </span>
                    </motion.div>
                  )}
                  {checkState === 'correct' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{
                        background: '#4ade8015',
                        border: '1px solid #4ade8044',
                        borderRadius: 12,
                        padding: '12px 16px',
                        marginBottom: 16,
                      }}
                    >
                      <span style={{ color: '#4ade80', fontSize: 13 }}>
                        🎉 Correct! Well done!
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Button */}
                {checkState === 'idle' ? (
                  <motion.button
                    whileTap={inputValue.trim() ? { scale: 0.96 } : {}}
                    onClick={handleCheck}
                    style={{
                      width: '100%',
                      padding: '14px 0',
                      borderRadius: 14,
                      border: 'none',
                      background: inputValue.trim() ? '#D8B66C' : '#2a2c2e',
                      color: inputValue.trim() ? '#111315' : '#555',
                      fontWeight: 700,
                      fontSize: 16,
                      cursor: inputValue.trim() ? 'pointer' : 'default',
                    }}
                  >
                    Check Answer
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleNext}
                    style={{
                      width: '100%',
                      padding: '14px 0',
                      borderRadius: 14,
                      border: 'none',
                      background: checkState === 'correct' ? '#4ade80' : '#D8B66C',
                      color: '#111315',
                      fontWeight: 700,
                      fontSize: 16,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    {checkState === 'correct' && <Check size={18} />}
                    Next →
                  </motion.button>
                )}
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
          Complete!
        </h2>
        <p style={{ color: '#777', fontSize: 14, margin: '8px 0 32px' }}>
          Fill in the Blank done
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
          <div style={{ color: '#D8B66C', fontSize: 40, fontWeight: 800 }}>{pct}%</div>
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
