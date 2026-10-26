-- ============================================================
-- إضافة حساب أدمن (Admin) جديد لنظام بيان
-- افتح Supabase Dashboard -> SQL Editor والصق هذا الكود واضغط Run
-- ============================================================

DO $$
DECLARE
  new_admin_email    TEXT := 'admin2@edu.com';       -- 👈 غير الإيميل هنا
  new_admin_password TEXT := 'password123';         -- 👈 غير كلمة المرور هنا
  new_admin_name     TEXT := 'أ. أحمد علي (أدمن)';   -- 👈 اكتب اسم الأدمن هنا
  existing_user_id   UUID;
  target_user_id     UUID := gen_random_uuid();
BEGIN

  -- 1. التحقق هل الإيميل مسجل مسبقاً في auth.users
  SELECT id INTO existing_user_id 
  FROM auth.users 
  WHERE lower(email) = lower(new_admin_email) 
  LIMIT 1;

  IF existing_user_id IS NOT NULL THEN
    -- إذا كان الإيميل مسجلاً بالفعل، يتم تحديث الباسورد والبيانات
    UPDATE auth.users
    SET encrypted_password = crypt(new_admin_password, gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        raw_user_meta_data = jsonb_build_object('full_name', new_admin_name, 'role', 'admin'),
        updated_at = NOW()
    WHERE id = existing_user_id;

    target_user_id := existing_user_id;
  ELSE
    -- إذا كان جديداً، يتم إنشاؤه مباشرة ومفعل فوراً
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
      is_super_admin
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      target_user_id,
      'authenticated',
      'authenticated',
      lower(new_admin_email),
      crypt(new_admin_password, gen_salt('bf')),
      NOW(),
      jsonb_build_object('full_name', new_admin_name, 'role', 'admin'),
      NOW(),
      NOW(),
      false
    );
  END IF;

  -- 2. ترقية أو إضافة البروفايل الخاص به في public.profiles ليكون role = admin
  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES (
    target_user_id,
    lower(new_admin_email),
    new_admin_name,
    'admin',
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    is_active = true,
    full_name = new_admin_name;

END $$;

-- التأكد من النتيجة وعرض حسابات الأدمن
SELECT id, email, full_name, role, is_active, created_at 
FROM public.profiles 
WHERE role = 'admin'
ORDER BY created_at DESC;
