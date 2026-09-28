-- ==============================================================================
-- Fix RLS Policies for Attendance Sessions and Attendance Records
-- ==============================================================================

-- 1. Enable RLS
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

-- 2. Drop all old restrictive policies to avoid conflicts
DROP POLICY IF EXISTS "att_sessions_teacher_insert" ON public.attendance_sessions;
DROP POLICY IF EXISTS "att_sessions_teacher_update" ON public.attendance_sessions;
DROP POLICY IF EXISTS "att_sessions_teacher_write" ON public.attendance_sessions;
DROP POLICY IF EXISTS "att_sessions_read" ON public.attendance_sessions;
DROP POLICY IF EXISTS "att_sessions_select_all" ON public.attendance_sessions;
DROP POLICY IF EXISTS "att_sessions_admin_all" ON public.attendance_sessions;
DROP POLICY IF EXISTS "att_sessions_teacher_all" ON public.attendance_sessions;

DROP POLICY IF EXISTS "att_records_teacher_write" ON public.attendance_records;
DROP POLICY IF EXISTS "att_records_teacher_update" ON public.attendance_records;
DROP POLICY IF EXISTS "att_records_read" ON public.attendance_records;
DROP POLICY IF EXISTS "att_records_select_all" ON public.attendance_records;
DROP POLICY IF EXISTS "att_records_admin_all" ON public.attendance_records;
DROP POLICY IF EXISTS "att_records_teacher_all" ON public.attendance_records;

-- 3. Admin Policies (Admins have full access to view, insert, update, and delete)
CREATE POLICY "Admins can manage attendance_sessions" ON public.attendance_sessions
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins can manage attendance_records" ON public.attendance_records
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- 4. Teacher Policies (Teachers can view, insert, and update attendance)
CREATE POLICY "Teachers can manage attendance_sessions" ON public.attendance_sessions
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'admin')));

CREATE POLICY "Teachers can manage attendance_records" ON public.attendance_records
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'admin')));

-- 5. Read-only for Students & other authenticated users
CREATE POLICY "Users can view attendance_sessions" ON public.attendance_sessions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can view attendance_records" ON public.attendance_records
  FOR SELECT TO authenticated USING (true);
