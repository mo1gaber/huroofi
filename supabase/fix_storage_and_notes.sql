-- ==============================================================================
-- 1. Create Storage Buckets for Notes and Assignments
-- ==============================================================================

-- Create 'notes' bucket if not exists and ensure it is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('notes', 'notes', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Create 'assignments' bucket if not exists and ensure it is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('assignments', 'assignments', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- ==============================================================================
-- 2. Storage Objects RLS Policies (Allow uploading & viewing files)
-- ==============================================================================

-- Drop existing storage policies if any to prevent conflicts
DROP POLICY IF EXISTS "Allow public read on notes bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated insert on notes bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update on notes bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete on notes bucket" ON storage.objects;

DROP POLICY IF EXISTS "Allow public read on assignments bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated insert on assignments bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update on assignments bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete on assignments bucket" ON storage.objects;

-- Policies for 'notes' bucket
CREATE POLICY "Allow public read on notes bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'notes');

CREATE POLICY "Allow authenticated insert on notes bucket"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'notes');

CREATE POLICY "Allow authenticated update on notes bucket"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'notes');

CREATE POLICY "Allow authenticated delete on notes bucket"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'notes');

-- Policies for 'assignments' bucket
CREATE POLICY "Allow public read on assignments bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'assignments');

CREATE POLICY "Allow authenticated insert on assignments bucket"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'assignments');

CREATE POLICY "Allow authenticated update on assignments bucket"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'assignments');

CREATE POLICY "Allow authenticated delete on assignments bucket"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'assignments');

-- ==============================================================================
-- 3. Fix RLS on public.notes table
-- ==============================================================================

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notes_admin_all" ON public.notes;
DROP POLICY IF EXISTS "notes_teacher_all" ON public.notes;
DROP POLICY IF EXISTS "notes_select_all" ON public.notes;
DROP POLICY IF EXISTS "notes_select" ON public.notes;
DROP POLICY IF EXISTS "notes_teacher_write" ON public.notes;

CREATE POLICY "notes_admin_all" ON public.notes
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "notes_teacher_all" ON public.notes
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('teacher', 'admin')));

CREATE POLICY "notes_select_all" ON public.notes
  FOR SELECT TO authenticated USING (true);
