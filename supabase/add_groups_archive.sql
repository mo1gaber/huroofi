-- ============================================================
-- Add is_archived column to groups table
-- Run this once in Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Add is_archived column with default false
ALTER TABLE public.groups 
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

-- 2. Add index for fast filtering of active groups
CREATE INDEX IF NOT EXISTS idx_groups_is_archived ON public.groups(is_archived);

-- 3. Notify schema reload
NOTIFY pgrst, 'reload schema';
