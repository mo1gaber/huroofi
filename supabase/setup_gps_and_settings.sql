-- ==============================================================================
-- 1. App Settings Table (For Center GPS Coordinates & Radius)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value text
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "Admins can manage app_settings" ON public.app_settings;

-- Allow all authenticated users (teachers, students, admins) to read settings
CREATE POLICY "Anyone can read app_settings"
  ON public.app_settings FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert/update settings
CREATE POLICY "Admins can manage app_settings"
  ON public.app_settings FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Default rows (if not exists)
INSERT INTO public.app_settings (key, value)
VALUES 
  ('center_lat', '0'),
  ('center_lng', '0'),
  ('center_radius_m', '300')
ON CONFLICT (key) DO NOTHING;

-- ==============================================================================
-- 2. Teacher Attendance Table (For GPS Check-in & Check-out)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.teacher_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  date date DEFAULT CURRENT_DATE,
  check_in_at timestamptz,
  check_out_at timestamptz,
  check_in_lat double precision,
  check_in_lng double precision,
  check_out_lat double precision,
  check_out_lng double precision,
  check_in_distance_m integer,
  check_out_distance_m integer,
  is_verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.teacher_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers manage own attendance" ON public.teacher_attendance;
DROP POLICY IF EXISTS "Admins view all attendance" ON public.teacher_attendance;

CREATE POLICY "Teachers manage own attendance"
  ON public.teacher_attendance FOR ALL
  TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Admins view all attendance"
  ON public.teacher_attendance FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
