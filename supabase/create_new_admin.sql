-- ============================================================
-- إضافة أو إصلاح حساب أدمن (Admin) في نظام بيان
-- انسخ هذا الكود بالكامل وضعه في Supabase Dashboard -> SQL Editor ثم اضغط Run
-- ============================================================

DO $$
DECLARE
  target_email    TEXT := 'nahed@edu.com';       -- 👈 البريد الإلكتروني للحساب
  target_password TEXT := 'password123';         -- 👈 كلمة المرور
  target_name     TEXT := 'أ.ناهد (أدمن)';       -- 👈 الاسم
  existing_id     UUID;
  new_id          UUID := gen_random_uuid();
BEGIN

  -- 1. فحص هل الحساب موجود مسبقاً في auth.users
  SELECT id INTO existing_id FROM auth.users WHERE lower(email) = lower(target_email) LIMIT 1;

  IF existing_id IS NOT NULL THEN
    -- إصلاح وتحديث الحساب بكافة الحقول الإلزامية التي يطلبها Supabase Auth (raw_app_meta_data وغيرها)
    UPDATE auth.users
    SET 
      encrypted_password = crypt(target_password, gen_salt('bf')),
      email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
      raw_app_meta_data = '{"provider": "email", "providers": ["email"]}'::jsonb,
      raw_user_meta_data = jsonb_build_object('full_name', target_name, 'role', 'admin'),
      aud = 'authenticated',
      role = 'authenticated',
      confirmation_token = '',
      recovery_token = '',
      email_change_token_new = '',
      email_change = '',
      updated_at = NOW()
    WHERE id = existing_id;

    new_id := existing_id;
  ELSE
    -- إنشاء الحساب لأول مرة بكامل الحقول الإلزامية المشفرة والمفعلة فوراً
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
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
      new_id,
      'authenticated',
      'authenticated',
      lower(target_email),
      crypt(target_password, gen_salt('bf')),
      NOW(),
      '{"provider": "email", "providers": ["email"]}'::jsonb,
      jsonb_build_object('full_name', target_name, 'role', 'admin'),
      NOW(),
      NOW(),
      false,
      '', '', '', ''
    );
  END IF;

  -- 2. ترقية وتثبيت الحساب في جدول public.profiles ليكون role = admin
  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES (
    new_id,
    lower(target_email),
    target_name,
    'admin',
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    is_active = true,
    full_name = target_name;

END $$;

-- عرض حسابات الأدمن للتأكيد
SELECT id, email, full_name, role, is_active 
FROM public.profiles 
WHERE role = 'admin'
ORDER BY created_at DESC;
