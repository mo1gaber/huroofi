-- ============================================================
-- Clean Slate Reset Script
-- WARNING: Running this in Supabase SQL Editor will TRUNCATE
-- all application tables while preserving database schema and structure.
-- ============================================================

TRUNCATE TABLE
  public.quiz_answers,
  public.quiz_attempts,
  public.questions,
  public.quizzes,
  public.submissions,
  public.assignments,
  public.notes,
  public.attendance_records,
  public.attendance_sessions,
  public.schedules,
  public.group_teachers,
  public.group_members,
  public.groups,
  public.subjects,
  public.classes,
  public.grades,
  public.announcements,
  public.notifications,
  public.fcm_tokens,
  public.payments,
  public.payroll,
  public.profiles
CASCADE;
