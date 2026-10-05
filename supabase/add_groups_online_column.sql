-- ============================================================
-- Add is_online column to groups table
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

ALTER TABLE public.groups 
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT false;

-- Add index for filtering
CREATE INDEX IF NOT EXISTS idx_groups_is_online ON public.groups (is_online);
