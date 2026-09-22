-- ============================================================
-- Educational Center PWA — Migration 003: Direct Profile Creation
-- Allows admins to create student/teacher profiles directly without
-- triggering Supabase Auth email rate limits.
-- ============================================================

-- 1. Drop foreign key constraint to auth.users if it exists
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. Ensure id has default gen_random_uuid()
ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 3. Grant full table permissions on public.profiles to authenticated users
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
