-- ============================================================
-- Migration: Arabic Quest Game System
-- Run in Supabase SQL Editor (Huroofi project)
-- ============================================================

-- ── Game Sets ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS aq_game_sets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  description  TEXT,
  game_type    TEXT NOT NULL CHECK (game_type IN (
                  'flashcard','multiple_choice','word_order',
                  'fill_blank','listening','memory')),
  level        TEXT DEFAULT 'beginner' CHECK (level IN ('beginner','intermediate','advanced')),
  is_published BOOLEAN DEFAULT false,
  play_count   INT DEFAULT 0,
  created_by   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ DEFAULT now(),
  updated_at   TIMESTAMPTZ DEFAULT now()
);

-- ── Game Items ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS aq_game_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_set_id  UUID NOT NULL REFERENCES aq_game_sets(id) ON DELETE CASCADE,
  sort_order   INT DEFAULT 0,

  -- Shared fields
  front_text   TEXT,          -- Arabic word / sentence
  back_text    TEXT,          -- Chinese / English answer
  hint         TEXT,          -- Optional hint
  transliteration TEXT,       -- Pronunciation guide

  -- Multiple choice
  options      JSONB,         -- ["选项1","选项2","选项3","选项4"]
  correct_index INT,          -- 0-based index of correct option

  -- Word order: shuffle Arabic words to form sentence
  words        JSONB,         -- ["أنا","أحب","القهوة"]  (shuffled display order)
  correct_order JSONB,        -- [0,1,2]  correct word indices

  -- Fill in blank
  sentence_with_blank TEXT,   -- "أنا ___ مصري"
  blank_answer TEXT,          -- "طالب"

  -- Listening (audio URL from Supabase Storage)
  audio_url    TEXT,

  -- Memory match pair key (items with same pair_key form a pair)
  pair_key     INT,

  -- Image (optional, for memory/flashcard)
  image_url    TEXT,

  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ── Game Sessions (student progress) ──────────────────────
CREATE TABLE IF NOT EXISTS aq_game_sessions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_set_id  UUID NOT NULL REFERENCES aq_game_sets(id) ON DELETE CASCADE,
  score        INT DEFAULT 0,
  total        INT DEFAULT 0,
  completed    BOOLEAN DEFAULT false,
  xp_earned    INT DEFAULT 0,
  played_at    TIMESTAMPTZ DEFAULT now()
);

-- ── RLS ───────────────────────────────────────────────────
ALTER TABLE aq_game_sets     ENABLE ROW LEVEL SECURITY;
ALTER TABLE aq_game_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE aq_game_sessions ENABLE ROW LEVEL SECURITY;

-- Game sets: anyone authenticated can read published
CREATE POLICY "read_published_games" ON aq_game_sets
  FOR SELECT USING (is_published = true OR auth.uid() IS NOT NULL);

-- Admin can do all
CREATE POLICY "admin_all_game_sets" ON aq_game_sets
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Game items: same as game sets
CREATE POLICY "read_game_items" ON aq_game_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM aq_game_sets WHERE id = game_set_id AND is_published = true)
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "admin_all_game_items" ON aq_game_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Game sessions: students manage their own
CREATE POLICY "student_own_sessions" ON aq_game_sessions
  FOR ALL USING (student_id = auth.uid());

CREATE POLICY "admin_read_all_sessions" ON aq_game_sessions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ── Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_game_items_set ON aq_game_items(game_set_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_game_sessions_student ON aq_game_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_set ON aq_game_sessions(game_set_id);

-- ── Seed sample data ──────────────────────────────────────
INSERT INTO aq_game_sets (name, description, game_type, level, is_published)
VALUES
  ('أرقام ١-١٠', 'تعلم الأرقام العربية من ١ إلى ١٠', 'flashcard', 'beginner', true),
  ('تحية وسلام', 'كلمات التحية الأساسية', 'multiple_choice', 'beginner', true),
  ('جملتي الأولى', 'رتّب كلمات جملتك الأولى', 'word_order', 'beginner', true),
  ('أملأ الفراغ', 'أكمل الجمل الناقصة', 'fill_blank', 'beginner', true),
  ('بطاقات الذاكرة', 'طابق الكلمة مع معناها', 'memory', 'beginner', true)
ON CONFLICT DO NOTHING;
