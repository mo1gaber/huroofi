-- ============================================================
-- Seed 3 Admin Accounts for Nour Al-Bayan Center
-- Run this in your Supabase SQL Editor
-- ============================================================

INSERT INTO public.profiles (id, email, full_name, role, is_active) VALUES
  (gen_random_uuid(), 'mody@edu.com', 'أ. محمد جابر (Mody Admin)', 'admin', true),
  (gen_random_uuid(), 'hussien@edu.com', 'أ. حسين (Hussien Admin)', 'admin', true),
  (gen_random_uuid(), 'salma@edu.com', 'أ. سلمى (Salma Admin)', 'admin', true)
ON CONFLICT (email) DO UPDATE SET
  role = 'admin',
  is_active = true;
