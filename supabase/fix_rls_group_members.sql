-- ==============================================================================
-- Fix RLS Policies for Linking Tables (group_members and group_teachers)
-- ==============================================================================

-- 1. Enable RLS
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_teachers ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Admins can manage group_members" ON public.group_members;
DROP POLICY IF EXISTS "Users can view group_members" ON public.group_members;
DROP POLICY IF EXISTS "Admins can manage group_teachers" ON public.group_teachers;
DROP POLICY IF EXISTS "Users can view group_teachers" ON public.group_teachers;

-- 3. Create Admin Full Access Policies
CREATE POLICY "Admins can manage group_members" ON public.group_members
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage group_teachers" ON public.group_teachers
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 4. Create View-Only Policies for all authenticated users
CREATE POLICY "Users can view group_members" ON public.group_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view group_teachers" ON public.group_teachers FOR SELECT TO authenticated USING (true);
