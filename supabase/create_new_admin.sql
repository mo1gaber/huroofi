-- ============================================================
-- إضافة حساب أدمن (Admin) جديد لنظام بيان
-- افتح Supabase Dashboard -> SQL Editor والصق هذا الكود واضغط Run
-- ============================================================

-- 1. ضع بيانات الأدمن الجديد هنا:
DO $$
DECLARE
  new_admin_email    TEXT := 'admin2@edu.com';       -- 👈 البريد الإلكتروني للأدمن الجديد
  new_admin_password TEXT := 'password123';         -- 👈 كلمة المرور
  new_admin_name     TEXT := 'أ. أحمد علي (أدمن)';   -- 👈 اسم الأدمن
  new_admin_id       UUID := gen_random_uuid();
BEGIN

  -- إضافة الحساب في auth.users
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
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    new_admin_id,
    'authenticated',
    'authenticated',
    new_admin_email,
    crypt(new_admin_password, gen_salt('bf')),
    NOW(),
    jsonb_build_object('full_name', new_admin_name, 'role', 'admin'),
    NOW(),
    NOW(),
    false, '', '', '', ''
  )
  ON CONFLICT (email) DO UPDATE SET
    encrypted_password = crypt(new_admin_password, gen_salt('bf')),
    raw_user_meta_data = jsonb_build_object('full_name', new_admin_name, 'role', 'admin');

  -- إضافة أو تحديث البروفايل الخاص به ليكون role = admin
  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES (
    new_admin_id,
    new_admin_email,
    new_admin_name,
    'admin',
    true
  )
  ON CONFLICT (email) DO UPDATE SET
    role = 'admin',
    is_active = true,
    full_name = new_admin_name;

END $$;

-- التأكد من الحساب بعد إنشائه
SELECT id, email, full_name, role, is_active, created_at 
FROM public.profiles 
WHERE role = 'admin'
ORDER BY created_at DESC;
