-- ============================================================
-- Clean Duplicate Attendance Sessions and Enforce Unique Constraint
-- Run this script once in Supabase Dashboard → SQL Editor
-- ============================================================

DO $$
DECLARE
  dup_record RECORD;
  canonical_id UUID;
  duplicate_id UUID;
BEGIN
  -- 1. Loop through all groups and dates that have duplicate sessions
  FOR dup_record IN
    SELECT group_id, session_date, COUNT(*) as cnt
    FROM attendance_sessions
    GROUP BY group_id, session_date
    HAVING COUNT(*) > 1
  LOOP
    -- Pick the canonical session (the earliest created one)
    SELECT id INTO canonical_id
    FROM attendance_sessions
    WHERE group_id = dup_record.group_id
      AND session_date = dup_record.session_date
    ORDER BY created_at ASC
    LIMIT 1;

    -- For every duplicate session other than canonical:
    FOR duplicate_id IN
      SELECT id
      FROM attendance_sessions
      WHERE group_id = dup_record.group_id
        AND session_date = dup_record.session_date
        AND id <> canonical_id
    LOOP
      -- Copy over notes or saved_at to canonical if canonical has none
      UPDATE attendance_sessions AS target
      SET 
        notes = COALESCE(target.notes, src.notes),
        saved_at = COALESCE(target.saved_at, src.saved_at),
        opened_at = COALESCE(target.opened_at, src.opened_at)
      FROM attendance_sessions AS src
      WHERE target.id = canonical_id AND src.id = duplicate_id;

      -- Delete attendance_records from the duplicate session if student already exists in canonical
      DELETE FROM attendance_records
      WHERE session_id = duplicate_id
        AND student_id IN (
          SELECT student_id FROM attendance_records WHERE session_id = canonical_id
        );

      -- Re-link remaining attendance_records to the canonical session
      UPDATE attendance_records
      SET session_id = canonical_id
      WHERE session_id = duplicate_id;

      -- Delete the duplicate session
      DELETE FROM attendance_sessions
      WHERE id = duplicate_id;
    END LOOP;
  END LOOP;
END $$;

-- 2. Add Unique Constraint so that no group can ever have duplicate sessions on the same date
ALTER TABLE attendance_sessions
  DROP CONSTRAINT IF EXISTS unique_group_session_date;

ALTER TABLE attendance_sessions
  ADD CONSTRAINT unique_group_session_date UNIQUE (group_id, session_date);

-- 3. Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_group_date
  ON attendance_sessions(group_id, session_date);
