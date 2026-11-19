import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Check, X, Trophy, RotateCcw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StudentShell } from '../../components/layout/StudentShell';

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface GameSet {
  id: string;
  name: string;
}

interface GameItem {
  id: string;
  sort_order: number;
  front_text: string;
  back_text: string;
  transliteration: string | null;
}

// â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

// â”€â”€â”€ Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function FlashcardGame() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [learning, setLearning] = useState<Set<string>>(new Set());
  const [done, setDone] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);

  // Fetch set info
  const { data: gameSet } = useQuery<GameSet>({
    queryKey: ['aq_game_set', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_sets')
        .select('id, name')
        .eq('id', setId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!setId,
  });

  // Fetch items
  const { data: items = [], isLoading } = useQuery<GameItem[]>({
    queryKey: ['aq_game_items', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_items')
        .select('id, sort_order, front_text, back_text, transliteration')
        .eq('game_set_id', setId!)
        .order('sort_order');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!setId,
  });

  const current = items[index];
  const progress = items.length > 0 ? (index / items.length) * 100 : 0;
  const xpEarned = known.size * 10;

  const handleKnown = () => {
    if (!current) return;
    setKnown((prev) => new Set(prev).add(current.id));
    advance();
  };

  const handleLearning = () => {
    if (!current) return;
    setLearning((prev) => new Set(prev).add(current.id));
    advance();
  };

  const advance = () => {
    setFlipped(false);
    setTimeout(() => {
      if (index + 1 >= items.length) {
        setDone(true);
        if (!sessionSaved) {
          setSessionSaved(true);
          saveSession({
            gameSetId: setId!,
            score: known.size + 1, // +1 because state isn't updated yet
            total: items.length,
            xpEarned: (known.size + 1) * 10,
          });
        }
      } else {
        setIndex((i) => i + 1);
      }
    }, 150);
  };

  if (isLoading) {
    return (
      <StudentShell>
        <LoadingSpinner />
      </StudentShell>
    );
  }

  if (done) {
    return (
      <StudentShell>
        <EndScreen
          known={known.size}
          total={items.length}
          xp={xpEarned}
          onReplay={() => {
            setIndex(0);
            setFlipped(false);
            setKnown(new Set());
            setLearning(new Set());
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
          <span style={{ color: '#fff', fontWeight: 600, flex: 1, textAlign: 'center' }}>
            {gameSet?.name ?? 'Flashcards'}
          </span>
          <span style={{ color: '#777', fontSize: 13 }}>
            {index + 1}/{items.length}
          </span>
        </div>

        {/* Progress bar */}
        <div
          style={{
            maxWidth: 448,
            margin: '0 auto',
            padding: '0 16px 20px',
          }}
        >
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
              style={{
                height: '100%',
                background: '#D8B66C',
                borderRadius: 4,
              }}
            />
          </div>
        </div>

        {/* Card area */}
        <div
          style={{
            maxWidth: 448,
            margin: '0 auto',
            padding: '0 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <AnimatePresence mode="wait">
            {current && (
              <FlipCard
                key={current.id}
                item={current}
                flipped={flipped}
                onFlip={() => setFlipped((f) => !f)}
              />
            )}
          </AnimatePresence>

          {/* Hint */}
          <p
            style={{
              color: '#555',
              fontSize: 12,
              marginTop: 12,
              textAlign: 'center',
            }}
          >
            Tap the card to reveal the answer
          </p>

          {/* Action buttons */}
          <div
            style={{
              display: 'flex',
              gap: 16,
              marginTop: 28,
              width: '100%',
            }}
          >
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={handleLearning}
              style={{
                flex: 1,
                padding: '14px 0',
                borderRadius: 14,
                background: '#ff6b6b22',
                color: '#ff6b6b',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                border: '1px solid #ff6b6b44',
              }}
            >
              <X size={18} />
              Still learning
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={handleKnown}
              style={{
                flex: 1,
                padding: '14px 0',
                borderRadius: 14,
                background: '#4ade8022',
                color: '#4ade80',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                border: '1px solid #4ade8044',
              }}
            >
              <Check size={18} />
              Known âœ“
            </motion.button>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}

// â”€â”€â”€ FlipCard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function FlipCard({
  item,
  flipped,
  onFlip,
}: {
  item: GameItem;
  flipped: boolean;
  onFlip: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      onClick={onFlip}
      style={{
        width: '100%',
        height: 260,
        perspective: 1200,
        cursor: 'pointer',
      }}
    >
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Front */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: '#1a1c1e',
            borderRadius: 20,
            border: '1px solid #2a2c2e',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 12,
          }}
        >
          <span
            style={{
              color: '#777',
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            Arabic
          </span>
          <span
            style={{
              color: '#D8B66C',
              fontSize: 42,
              fontFamily: '"Noto Naskh Arabic", serif',
              direction: 'rtl',
              textAlign: 'center',
              lineHeight: 1.4,
            }}
          >
            {item.front_text}
          </span>
          {item.transliteration && (
            <span style={{ color: '#555', fontSize: 14 }}>
              {item.transliteration}
            </span>
          )}
        </div>

        {/* Back */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: '#1a1c1e',
            borderRadius: 20,
            border: '1px solid #D8B66C55',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 12,
          }}
        >
          <span
            style={{
              color: '#777',
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            Translation
          </span>
          <span
            style={{
              color: '#fff',
              fontSize: 32,
              fontFamily: '"Noto Serif SC", serif',
              textAlign: 'center',
              lineHeight: 1.4,
            }}
          >
            {item.back_text}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// â”€â”€â”€ EndScreen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function EndScreen({
  known,
  total,
  xp,
  onReplay,
  onBack,
}: {
  known: number;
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
        style={{ textAlign: 'center' }}
      >
        <Trophy size={56} color="#D8B66C" style={{ marginBottom: 16 }} />
        <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 700, margin: 0 }}>
          Session Complete!
        </h2>
        <p style={{ color: '#777', fontSize: 14, margin: '8px 0 32px' }}>
          You went through all the cards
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
          <StatRow label="Cards Known" value={`${known} / ${total}`} color="#4ade80" />
          <StatRow
            label="Still Learning"
            value={`${total - known} / ${total}`}
            color="#ff6b6b"
          />
          <StatRow label="XP Earned" value={`+${xp} XP`} color="#D8B66C" />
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

function StatRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '10px 0',
        borderBottom: '1px solid #2a2c2e',
      }}
    >
      <span style={{ color: '#777', fontSize: 14 }}>{label}</span>
      <span style={{ color, fontWeight: 700, fontSize: 15 }}>{value}</span>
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
