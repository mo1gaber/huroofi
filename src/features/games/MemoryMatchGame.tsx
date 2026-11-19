import { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Trophy, RotateCcw, Timer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StudentShell } from '../../components/layout/StudentShell';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GameItem {
  id: string;
  pair_key: number;
  front_text: string;
  back_text: string;
}

interface Card {
  uid: string;      // unique per card (id + side)
  pairKey: number;
  text: string;
  side: 'front' | 'back';
}

type CardState = 'hidden' | 'revealed' | 'matched';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

async function saveSession(params: {
  gameSetId: string;
  xpEarned: number;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('aq_game_sessions').insert({
    student_id: user.id,
    game_set_id: params.gameSetId,
    score: 1,
    total: 1,
    completed: true,
    xp_earned: params.xpEarned,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MemoryMatchGame() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();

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
    queryKey: ['aq_game_items_mem', setId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_items')
        .select('id, pair_key, front_text, back_text')
        .eq('game_set_id', setId!)
        .order('pair_key');
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!setId,
  });

  // Build shuffled deck
  const deck = useMemo<Card[]>(() => {
    const cards: Card[] = [];
    items.forEach((item) => {
      cards.push({
        uid: `${item.id}-front`,
        pairKey: item.pair_key,
        text: item.front_text,
        side: 'front',
      });
      cards.push({
        uid: `${item.id}-back`,
        pairKey: item.pair_key,
        text: item.back_text,
        side: 'back',
      });
    });
    return shuffle(cards);
  }, [items]);

  const [cardStates, setCardStates] = useState<Record<string, CardState>>({});
  const [revealed, setRevealed] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef(false);

  // Reset card states when deck changes
  useEffect(() => {
    if (deck.length > 0) {
      const initial: Record<string, CardState> = {};
      deck.forEach((c) => (initial[c.uid] = 'hidden'));
      setCardStates(initial);
    }
  }, [deck]);

  // Timer
  useEffect(() => {
    if (done && timerRef.current) {
      clearInterval(timerRef.current);
    }
  }, [done]);

  const startTimer = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
  };

  const handleCardTap = (card: Card) => {
    if (locked) return;
    if (cardStates[card.uid] !== 'hidden') return;
    if (revealed.includes(card.uid)) return;

    startTimer();

    const newRevealed = [...revealed, card.uid];
    setRevealed(newRevealed);
    setCardStates((prev) => ({ ...prev, [card.uid]: 'revealed' }));

    if (newRevealed.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);

      const [uid1, uid2] = newRevealed;
      const card1 = deck.find((c) => c.uid === uid1)!;
      const card2 = deck.find((c) => c.uid === uid2)!;

      if (card1.pairKey === card2.pairKey) {
        // Match!
        setCardStates((prev) => ({
          ...prev,
          [uid1]: 'matched',
          [uid2]: 'matched',
        }));
        setRevealed([]);
        setLocked(false);

        // Check if all matched
        setTimeout(() => {
          setCardStates((prev) => {
            const allMatched = Object.values(prev).every(
              (s) => s === 'matched' || s === 'revealed'
            );
            const matchedCount = Object.values(prev).filter(
              (s) => s === 'matched'
            ).length;
            if (matchedCount + 2 >= deck.length) {
              setDone(true);
              if (timerRef.current) clearInterval(timerRef.current);
            }
            return prev;
          });
        }, 100);
      } else {
        // No match – flip back
        setTimeout(() => {
          setCardStates((prev) => ({
            ...prev,
            [uid1]: 'hidden',
            [uid2]: 'hidden',
          }));
          setRevealed([]);
          setLocked(false);
        }, 1000);
      }
    }
  };

  // Compute XP
  const xp = useMemo(() => {
    if (!done) return 0;
    const bonus = Math.max(0, 50 - moves * 2);
    return 100 + bonus;
  }, [done, moves]);

  useEffect(() => {
    if (done && !sessionSaved) {
      setSessionSaved(true);
      saveSession({ gameSetId: setId!, xpEarned: xp });
    }
  }, [done]);

  if (isLoading) return <StudentShell><LoadingSpinner /></StudentShell>;

  if (done) {
    return (
      <StudentShell>
        <EndScreen
          moves={moves}
          time={elapsed}
          xp={xp}
          onReplay={() => {
            setCardStates({});
            setRevealed([]);
            setMoves(0);
            setElapsed(0);
            setDone(false);
            setLocked(false);
            setSessionSaved(false);
            startedRef.current = false;
          }}
          onBack={() => navigate('/student/games')}
        />
      </StudentShell>
    );
  }

  const matchedCount = Object.values(cardStates).filter(
    (s) => s === 'matched'
  ).length;
  const totalPairs = deck.length / 2;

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
            {gameSet?.name ?? 'Memory Match'}
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              color: '#777',
              fontSize: 13,
            }}
          >
            <Timer size={14} />
            {formatTime(elapsed)}
          </div>
        </div>

        {/* Stats row */}
        <div
          style={{
            maxWidth: 448,
            margin: '0 auto',
            padding: '8px 16px 16px',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ color: '#777', fontSize: 13 }}>Moves: {moves}</span>
          <span style={{ color: '#D8B66C', fontSize: 13 }}>
            {matchedCount / 2} / {totalPairs} pairs
          </span>
        </div>

        {/* Grid */}
        <div
          style={{
            maxWidth: 448,
            margin: '0 auto',
            padding: '0 12px',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 8,
          }}
        >
          {deck.map((card) => (
            <MemoryCard
              key={card.uid}
              card={card}
              state={cardStates[card.uid] ?? 'hidden'}
              onTap={() => handleCardTap(card)}
            />
          ))}
        </div>
      </div>
    </StudentShell>
  );
}

// ─── MemoryCard ───────────────────────────────────────────────────────────────

function MemoryCard({
  card,
  state,
  onTap,
}: {
  card: Card;
  state: CardState;
  onTap: () => void;
}) {
  const isFlipped = state === 'revealed' || state === 'matched';
  const isMatched = state === 'matched';

  return (
    <motion.div
      whileTap={state === 'hidden' ? { scale: 0.9 } : {}}
      onClick={onTap}
      style={{
        height: 80,
        perspective: 600,
        cursor: state === 'hidden' ? 'pointer' : 'default',
      }}
    >
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Back of card (hidden face) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: '#1a1c1e',
            borderRadius: 10,
            border: '1.5px solid #2a2c2e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ color: '#D8B66C', fontSize: 20 }}>🎴</span>
        </div>

        {/* Front of card (content) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: isMatched ? '#D8B66C22' : '#1a1c1e',
            borderRadius: 10,
            border: `1.5px solid ${isMatched ? '#D8B66C' : '#444'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 6,
            overflow: 'hidden',
          }}
        >
          <span
            style={{
              color: isMatched ? '#D8B66C' : '#fff',
              fontSize: card.side === 'front' ? 16 : 12,
              fontFamily:
                card.side === 'front'
                  ? '"Noto Naskh Arabic", serif'
                  : '"Noto Serif SC", serif',
              direction: card.side === 'front' ? 'rtl' : 'ltr',
              textAlign: 'center',
              lineHeight: 1.3,
              wordBreak: 'break-word',
            }}
          >
            {card.text}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── EndScreen ────────────────────────────────────────────────────────────────

function EndScreen({
  moves,
  time,
  xp,
  onReplay,
  onBack,
}: {
  moves: number;
  time: number;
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
        <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
        <h2 style={{ color: '#fff', fontSize: 26, fontWeight: 700, margin: 0 }}>
          All Matched!
        </h2>
        <p style={{ color: '#777', fontSize: 14, margin: '8px 0 32px' }}>
          Excellent memory!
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
          <StatRow label="Moves" value={String(moves)} color="#fff" />
          <StatRow label="Time" value={formatTime(time)} color="#fff" />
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
