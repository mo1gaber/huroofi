import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckSquare,
  AlignLeft,
  PenLine,
  Headphones,
  Grid3X3,
  Play,
  Star,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { StudentShell } from '../../components/layout/StudentShell';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GameSet {
  id: string;
  name: string;
  description: string | null;
  game_type: string;
  level: string | null;
  play_count: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GAME_TYPES: {
  key: string;
  label: string;
  icon: React.ReactNode;
  route: (id: string) => string;
}[] = [
  {
    key: 'flashcard',
    label: 'Flashcards',
    icon: <BookOpen size={18} />,
    route: (id) => `/student/games/flashcard/${id}`,
  },
  {
    key: 'multiple_choice',
    label: 'Multiple Choice',
    icon: <CheckSquare size={18} />,
    route: (id) => `/student/games/quiz/${id}`,
  },
  {
    key: 'word_order',
    label: 'Word Order',
    icon: <AlignLeft size={18} />,
    route: (id) => `/student/games/word-order/${id}`,
  },
  {
    key: 'fill_blank',
    label: 'Fill in the Blank',
    icon: <PenLine size={18} />,
    route: (id) => `/student/games/fill-blank/${id}`,
  },
  {
    key: 'listening',
    label: 'Listening',
    icon: <Headphones size={18} />,
    route: (id) => `/student/games/listening/${id}`,
  },
  {
    key: 'memory',
    label: 'Memory Match',
    icon: <Grid3X3 size={18} />,
    route: (id) => `/student/games/memory/${id}`,
  },
];

const LEVEL_COLORS: Record<string, string> = {
  beginner: '#4ade80',
  intermediate: '#D8B66C',
  advanced: '#f87171',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getLevelColor(level: string | null) {
  if (!level) return '#777';
  return LEVEL_COLORS[level.toLowerCase()] ?? '#777';
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GamesHubPage() {
  const navigate = useNavigate();

  const { data: gameSets, isLoading } = useQuery<GameSet[]>({
    queryKey: ['aq_game_sets', 'published'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aq_game_sets')
        .select('id, name, description, game_type, level, play_count')
        .eq('is_published', true)
        .order('game_type')
        .order('level');
      if (error) throw error;
      return data ?? [];
    },
  });

  // Group by game_type
  const grouped = GAME_TYPES.map((type) => ({
    ...type,
    sets: (gameSets ?? []).filter((s) => s.game_type === type.key),
  }));

  return (
    <StudentShell>
      <div
        style={{ background: '#111315', minHeight: '100vh', paddingBottom: 40 }}
      >
        {/* Header */}
        <div style={{ padding: '24px 16px 8px' }}>
          <motion.h1
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              color: '#D8B66C',
              fontSize: 26,
              fontWeight: 700,
              margin: 0,
            }}
          >
            Arabic Quest 🎮
          </motion.h1>
          <p style={{ color: '#777', fontSize: 13, marginTop: 4 }}>
            Choose a game to practise your Arabic
          </p>
        </div>

        {isLoading ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              paddingTop: 80,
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
        ) : (
          <div
            style={{ maxWidth: 448, margin: '0 auto', padding: '0 12px' }}
          >
            {grouped.map((section, si) => (
              <motion.div
                key={section.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: si * 0.07 }}
                style={{ marginBottom: 28 }}
              >
                {/* Section header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 10,
                    padding: '0 4px',
                  }}
                >
                  <span style={{ color: '#D8B66C' }}>{section.icon}</span>
                  <span
                    style={{
                      color: '#fff',
                      fontWeight: 600,
                      fontSize: 15,
                    }}
                  >
                    {section.label}
                  </span>
                  <span
                    style={{
                      color: '#777',
                      fontSize: 12,
                      marginLeft: 'auto',
                    }}
                  >
                    {section.sets.length} set
                    {section.sets.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {section.sets.length === 0 ? (
                  <p
                    style={{
                      color: '#444',
                      fontSize: 13,
                      padding: '12px 4px',
                      fontStyle: 'italic',
                    }}
                  >
                    No sets published yet
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {section.sets.map((set, ci) => (
                      <GameCard
                        key={set.id}
                        set={set}
                        index={ci}
                        levelColor={getLevelColor(set.level)}
                        onPlay={() => navigate(section.route(set.id))}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
}

// ─── GameCard ─────────────────────────────────────────────────────────────────

function GameCard({
  set,
  index,
  levelColor,
  onPlay,
}: {
  set: GameSet;
  index: number;
  levelColor: string;
  onPlay: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      whileTap={{ scale: 0.98 }}
      style={{
        background: '#1a1c1e',
        borderRadius: 14,
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        border: '1px solid #2a2c2e',
      }}
    >
      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              color: '#fff',
              fontWeight: 600,
              fontSize: 15,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: 180,
            }}
          >
            {set.name}
          </span>
          {set.level && (
            <span
              style={{
                background: `${levelColor}22`,
                color: levelColor,
                fontSize: 10,
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: 20,
                textTransform: 'capitalize',
                border: `1px solid ${levelColor}44`,
              }}
            >
              {set.level}
            </span>
          )}
        </div>
        {set.description && (
          <p
            style={{
              color: '#777',
              fontSize: 12,
              margin: '4px 0 0',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {set.description}
          </p>
        )}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            marginTop: 6,
          }}
        >
          <Star size={11} color="#D8B66C" fill="#D8B66C" />
          <span style={{ color: '#777', fontSize: 11 }}>
            {set.play_count.toLocaleString()} plays
          </span>
        </div>
      </div>

      {/* Play button */}
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={onPlay}
        style={{
          background: '#D8B66C',
          color: '#111315',
          border: 'none',
          borderRadius: 10,
          padding: '10px 16px',
          fontWeight: 700,
          fontSize: 13,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          flexShrink: 0,
        }}
      >
        <Play size={13} fill="#111315" />
        Play
      </motion.button>
    </motion.div>
  );
}
