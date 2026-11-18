-- ============================================================
-- Migration 006: Arabic Quest Helper Functions & Fixes
-- Run this in Supabase SQL Editor after migration 005
-- ============================================================

-- ── XP Increment Function ─────────────────────────────────────────────────────
-- Called by LessonPage.tsx via supabase.rpc('increment_xp', ...)
CREATE OR REPLACE FUNCTION increment_xp(user_id UUID, xp_amount INTEGER)
RETURNS void AS $$
  UPDATE profiles
  SET xp_total = COALESCE(xp_total, 0) + xp_amount
  WHERE id = user_id;
$$ LANGUAGE sql SECURITY DEFINER;

-- ── Streak Update Function ────────────────────────────────────────────────────
-- Called when a student completes a lesson
CREATE OR REPLACE FUNCTION update_learning_streak(p_user_id UUID)
RETURNS void AS $$
DECLARE
  today DATE := CURRENT_DATE;
  last_activity DATE;
  current_streak INTEGER;
BEGIN
  SELECT last_activity_date, streak_days
  INTO last_activity, current_streak
  FROM learning_streaks
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    -- First time - create streak record
    INSERT INTO learning_streaks (user_id, streak_days, last_activity_date, longest_streak)
    VALUES (p_user_id, 1, today, 1)
    ON CONFLICT (user_id) DO NOTHING;
  ELSIF last_activity = today THEN
    -- Already logged today, no change
    NULL;
  ELSIF last_activity = today - INTERVAL '1 day' THEN
    -- Consecutive day - increment streak
    UPDATE learning_streaks
    SET
      streak_days = streak_days + 1,
      last_activity_date = today,
      longest_streak = GREATEST(longest_streak, streak_days + 1)
    WHERE user_id = p_user_id;
  ELSE
    -- Streak broken - reset to 1
    UPDATE learning_streaks
    SET streak_days = 1, last_activity_date = today
    WHERE user_id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ── Ensure profiles table has AQ columns ─────────────────────────────────────
-- (Safe: adds columns only if they don't exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'student_category') THEN
    ALTER TABLE profiles ADD COLUMN student_category TEXT CHECK (student_category IN ('bayan_center', 'external'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'preferred_language') THEN
    ALTER TABLE profiles ADD COLUMN preferred_language TEXT DEFAULT 'zh' CHECK (preferred_language IN ('zh', 'ar', 'en'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'xp_total') THEN
    ALTER TABLE profiles ADD COLUMN xp_total INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
    ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'bio') THEN
    ALTER TABLE profiles ADD COLUMN bio TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_active') THEN
    ALTER TABLE profiles ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
  END IF;
END $$;

-- ── Enroll bayan_center students automatically ────────────────────────────────
-- Function to auto-enroll a bayan_center student in all published free courses
CREATE OR REPLACE FUNCTION auto_enroll_bayan_student(p_user_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO course_enrollments (user_id, course_id, is_active)
  SELECT p_user_id, id, TRUE
  FROM courses
  WHERE is_published = TRUE
  ON CONFLICT (user_id, course_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ── Grant execute permissions ─────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION increment_xp(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION update_learning_streak(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION auto_enroll_bayan_student(UUID) TO authenticated;
