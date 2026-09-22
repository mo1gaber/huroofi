-- ==============================================================================
-- Fix RLS Policies for All Tables to allow Admins to insert/update/delete
-- ==============================================================================

-- 1. Enable RLS on all tables
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing policies to avoid conflicts (optional but recommended)
DROP POLICY IF EXISTS "Admins can manage schedules" ON public.schedules;
DROP POLICY IF EXISTS "Users can view schedules" ON public.schedules;

-- 3. Create Admin Full Access Policies
-- Admins can do everything (SELECT, INSERT, UPDATE, DELETE) on these tables

CREATE POLICY "Admins can manage schedules" ON public.schedules
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage classes" ON public.classes
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage subjects" ON public.subjects
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage groups" ON public.groups
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage assignments" ON public.assignments
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage quizzes" ON public.quizzes
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage grades" ON public.grades
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage attendance" ON public.attendance
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage announcements" ON public.announcements
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage notifications" ON public.notifications
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));


-- 4. Create View-Only Policies for all authenticated users (Students/Teachers)
-- This allows them to read the data, but not modify it.

CREATE POLICY "Users can view schedules" ON public.schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view classes" ON public.classes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view subjects" ON public.subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view groups" ON public.groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view assignments" ON public.assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view quizzes" ON public.quizzes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view grades" ON public.grades FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view attendance" ON public.attendance FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view announcements" ON public.announcements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can view notifications" ON public.notifications FOR SELECT TO authenticated USING (true);
