-- ============================================================
-- تنظيف الجلسات التي تم فتحها ولم يتم حفظها (saved_at IS NULL)
-- تشغيل هذا الكود في Supabase Dashboard -> SQL Editor (اختياري لتنظيف الداتا القديمة)
-- ============================================================

-- 1. حذف سجلات الحضور المرتبطة بالجلسات غير المحفوظة
DELETE FROM public.attendance_records
WHERE session_id IN (
  SELECT id FROM public.attendance_sessions WHERE saved_at IS NULL
);

-- 2. حذف الجلسات التي لم يضغط المدرس فيها على "حفظ الكشف"
DELETE FROM public.attendance_sessions
WHERE saved_at IS NULL;

-- 3. إظهار عدد المحاضرات المعتمدة والمحفوظة للتأكيد
SELECT COUNT(*) as total_verified_saved_sessions
FROM public.attendance_sessions;
