-- ============================================================
-- Create 3 Admin Auth Accounts for Nour Al-Bayan (بيان)
-- STEP 1: Run this in Supabase SQL Editor to create real login accounts
-- Password for all accounts: password123
-- ============================================================

-- Insert into auth.users directly (bypasses email rate limits completely)
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data,
  created_at,
  updated_at,
  is_super_admin,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'mody@edu.com',
    crypt('password123', gen_salt('bf')),
    NOW(),
    '{"full_name": "أ. محمد جابر (Mody)", "role": "admin"}'::jsonb,
    NOW(),
    NOW(),
    false, '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'hussien@edu.com',
    crypt('password123', gen_salt('bf')),
    NOW(),
    '{"full_name": "أ. حسين (Hussien)", "role": "admin"}'::jsonb,
    NOW(),
    NOW(),
    false, '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'salma@edu.com',
    crypt('password123', gen_salt('bf')),
    NOW(),
    '{"full_name": "أ. سلمى (Salma)", "role": "admin"}'::jsonb,
    NOW(),
    NOW(),
    false, '', '', '', ''
  )
ON CONFLICT (email) DO NOTHING;

-- STEP 2: Make sure their profiles have admin role
-- (The handle_new_user trigger should auto-create them, but just in case)
UPDATE public.profiles
SET role = 'admin', is_active = true
WHERE email IN ('mody@edu.com', 'hussien@edu.com', 'salma@edu.com');

-- STEP 3: Verify the accounts were created
SELECT email, role, is_active, created_at 
FROM public.profiles 
WHERE email IN ('mody@edu.com', 'hussien@edu.com', 'salma@edu.com')
ORDER BY email;
