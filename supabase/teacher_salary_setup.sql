-- ============================================================
-- Teacher Salary / Lecture Log Setup
-- Run this once in Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS teacher_lecture_log (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id    UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lecture_date  DATE        NOT NULL DEFAULT CURRENT_DATE,
  lecture_name  TEXT        NOT NULL DEFAULT 'محاضرة',
  notes         TEXT,
  price_per_lecture INTEGER NOT NULL DEFAULT 100,
  source        TEXT        NOT NULL DEFAULT 'manual',  -- 'manual' | 'qr'
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE teacher_lecture_log ENABLE ROW LEVEL SECURITY;

-- Admins: full access
CREATE POLICY "admin_all" ON teacher_lecture_log
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Teachers: read own only
CREATE POLICY "teacher_read_own" ON teacher_lecture_log
  FOR SELECT
  USING (teacher_id = auth.uid());

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_teacher_lecture_log_teacher_id
  ON teacher_lecture_log (teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_lecture_log_date
  ON teacher_lecture_log (lecture_date);
