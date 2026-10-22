-- ============================================================
-- Add session_price column to groups table
-- Run this once in Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Add session_price column with default 100 EGP
ALTER TABLE public.groups 
ADD COLUMN IF NOT EXISTS session_price NUMERIC NOT NULL DEFAULT 100;

-- 2. Add comment for documentation
COMMENT ON COLUMN public.groups.session_price IS 'سعر الحصة للمجموعة بالجنيه المصري المستخدم في حساب راتب المدرس وتقارير المحاضرات';

-- 3. Notify schema reload
NOTIFY pgrst, 'reload schema';
