-- ============================================================
-- HUROOFI / ARABIC QUEST — BAYAN EDUCATION (百言教育)
-- COMPLETE DATABASE INITIALIZATION SCRIPT FOR SUPABASE
-- Run this ONCE in the Supabase SQL Editor of project 'Huroofi'
-- ============================================================


-- >>> START MIGRATION: C:\Users\modym\educational-center\supabase\migrations\001_initial_schema.sql <<<

-- ============================================================
-- Educational Center PWA — Initial Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  avatar_url  TEXT,
  phone       TEXT,
  date_of_birth DATE,
  address     TEXT,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_profiles_role      ON public.profiles(role);
CREATE INDEX idx_profiles_email     ON public.profiles(email);
CREATE INDEX idx_profiles_is_active ON public.profiles(is_active);

-- ============================================================
-- CLASSES (e.g. Grade 10, Grade 11)
-- ============================================================
CREATE TABLE public.classes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  created_by  UUID REFERENCES public.profiles(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_classes_name ON public.classes(name);

-- ============================================================
-- SUBJECTS (e.g. Mathematics, Physics)
-- ============================================================
CREATE TABLE public.subjects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  code        TEXT UNIQUE,
  description TEXT,
  created_by  UUID REFERENCES public.profiles(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subjects_name ON public.subjects(name);
CREATE INDEX idx_subjects_code ON public.subjects(code);

-- ============================================================
-- GROUPS (Class + Subject combination)
-- ============================================================
CREATE TABLE public.groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  class_id    UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id  UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  academic_year TEXT NOT NULL DEFAULT to_char(NOW(), 'YYYY'),
  is_active   BOOLEAN DEFAULT TRUE,
  created_by  UUID REFERENCES public.profiles(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_groups_class_id   ON public.groups(class_id);
CREATE INDEX idx_groups_subject_id ON public.groups(subject_id);
CREATE INDEX idx_groups_active     ON public.groups(is_active);

-- ============================================================
-- GROUP MEMBERS (Students in a group)
-- ============================================================
CREATE TABLE public.group_members (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, student_id)
);

CREATE INDEX idx_group_members_group   ON public.group_members(group_id);
CREATE INDEX idx_group_members_student ON public.group_members(student_id);

-- ============================================================
-- GROUP TEACHERS (Teachers assigned to a group)
-- ============================================================
CREATE TABLE public.group_teachers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, teacher_id)
);

CREATE INDEX idx_group_teachers_group   ON public.group_teachers(group_id);
CREATE INDEX idx_group_teachers_teacher ON public.group_teachers(teacher_id);

-- ============================================================
-- SCHEDULES (Weekly timetable)
-- ============================================================
CREATE TABLE public.schedules (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sun, 6=Sat
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  room        TEXT,
  created_by  UUID REFERENCES public.profiles(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_schedules_group   ON public.schedules(group_id);
CREATE INDEX idx_schedules_day     ON public.schedules(day_of_week);

-- ============================================================
-- ATTENDANCE SESSIONS (Per class session)
-- ============================================================
CREATE TABLE public.attendance_sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id),
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, session_date)
);

CREATE INDEX idx_att_sessions_group   ON public.attendance_sessions(group_id);
CREATE INDEX idx_att_sessions_date    ON public.attendance_sessions(session_date);
CREATE INDEX idx_att_sessions_teacher ON public.attendance_sessions(teacher_id);

-- ============================================================
-- ATTENDANCE RECORDS (Per student per session)
-- ============================================================
CREATE TABLE public.attendance_records (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status      TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late')),
  note        TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, student_id)
);

CREATE INDEX idx_att_records_session ON public.attendance_records(session_id);
CREATE INDEX idx_att_records_student ON public.attendance_records(student_id);
CREATE INDEX idx_att_records_status  ON public.attendance_records(status);

-- ============================================================
-- ASSIGNMENTS (Homework / tasks)
-- ============================================================
CREATE TABLE public.assignments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id     UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  teacher_id   UUID NOT NULL REFERENCES public.profiles(id),
  title        TEXT NOT NULL,
  description  TEXT,
  file_url     TEXT, -- Supabase Storage URL
  due_date     TIMESTAMPTZ,
  max_score    INTEGER DEFAULT 100,
  is_published BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_assignments_group    ON public.assignments(group_id);
CREATE INDEX idx_assignments_teacher  ON public.assignments(teacher_id);
CREATE INDEX idx_assignments_due_date ON public.assignments(due_date);
CREATE INDEX idx_assignments_published ON public.assignments(is_published);

-- ============================================================
-- SUBMISSIONS (Student homework submissions)
-- ============================================================
CREATE TABLE public.submissions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  student_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content       TEXT,
  file_url      TEXT, -- Supabase Storage URL
  score         NUMERIC(5,2),
  feedback      TEXT,
  status        TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded', 'late')),
  submitted_at  TIMESTAMPTZ DEFAULT NOW(),
  graded_at     TIMESTAMPTZ,
  graded_by     UUID REFERENCES public.profiles(id),
  UNIQUE(assignment_id, student_id)
);

CREATE INDEX idx_submissions_assignment ON public.submissions(assignment_id);
CREATE INDEX idx_submissions_student    ON public.submissions(student_id);
CREATE INDEX idx_submissions_status     ON public.submissions(status);

-- ============================================================
-- NOTES (PDF notes uploaded by teachers)
-- ============================================================
CREATE TABLE public.notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id),
  title       TEXT NOT NULL,
  description TEXT,
  file_url    TEXT NOT NULL, -- Supabase Storage URL (PDF)
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notes_group   ON public.notes(group_id);
CREATE INDEX idx_notes_teacher ON public.notes(teacher_id);

-- ============================================================
-- QUIZZES
-- ============================================================
CREATE TABLE public.quizzes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id     UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  created_by   UUID NOT NULL REFERENCES public.profiles(id),
  title        TEXT NOT NULL,
  description  TEXT,
  time_limit   INTEGER, -- minutes, NULL = no limit
  max_attempts INTEGER DEFAULT 1,
  start_date   TIMESTAMPTZ,
  end_date     TIMESTAMPTZ,
  is_published BOOLEAN DEFAULT FALSE,
  show_results BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_quizzes_group     ON public.quizzes(group_id);
CREATE INDEX idx_quizzes_published ON public.quizzes(is_published);
CREATE INDEX idx_quizzes_dates     ON public.quizzes(start_date, end_date);

-- ============================================================
-- QUESTIONS
-- ============================================================
CREATE TABLE public.questions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id        UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_text  TEXT NOT NULL,
  question_type  TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'true_false')),
  options        JSONB, -- [{"id":"a","text":"Option A"},...]
  correct_answer TEXT NOT NULL, -- option id or "true"/"false"
  points         NUMERIC(5,2) DEFAULT 1,
  order_index    INTEGER DEFAULT 0,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_questions_quiz  ON public.questions(quiz_id);
CREATE INDEX idx_questions_order ON public.questions(order_index);

-- ============================================================
-- QUIZ ATTEMPTS
-- ============================================================
CREATE TABLE public.quiz_attempts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id      UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  student_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  started_at   TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  score        NUMERIC(5,2),
  total_points NUMERIC(5,2),
  percentage   NUMERIC(5,2),
  status       TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'timed_out')),
  UNIQUE(quiz_id, student_id) -- one attempt per student (configurable via max_attempts later)
);

CREATE INDEX idx_attempts_quiz    ON public.quiz_attempts(quiz_id);
CREATE INDEX idx_attempts_student ON public.quiz_attempts(student_id);
CREATE INDEX idx_attempts_status  ON public.quiz_attempts(status);

-- ============================================================
-- QUIZ ANSWERS (Per question answer in an attempt)
-- ============================================================
CREATE TABLE public.quiz_answers (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id   UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id  UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  answer       TEXT,
  is_correct   BOOLEAN,
  points_earned NUMERIC(5,2) DEFAULT 0,
  UNIQUE(attempt_id, question_id)
);

CREATE INDEX idx_answers_attempt  ON public.quiz_answers(attempt_id);
CREATE INDEX idx_answers_question ON public.quiz_answers(question_id);

-- ============================================================
-- GRADES (Published grades per subject)
-- ============================================================
CREATE TABLE public.grades (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_id    UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id),
  grade_type  TEXT NOT NULL CHECK (grade_type IN ('midterm', 'final', 'quiz', 'assignment', 'participation', 'other')),
  title       TEXT NOT NULL,
  score       NUMERIC(5,2) NOT NULL,
  max_score   NUMERIC(5,2) DEFAULT 100,
  notes       TEXT,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_grades_student ON public.grades(student_id);
CREATE INDEX idx_grades_group   ON public.grades(group_id);
CREATE INDEX idx_grades_type    ON public.grades(grade_type);

-- ============================================================
-- ANNOUNCEMENTS
-- ============================================================
CREATE TABLE public.announcements (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by   UUID NOT NULL REFERENCES public.profiles(id),
  title        TEXT NOT NULL,
  content      TEXT NOT NULL,
  audience     TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'teachers', 'students', 'group')),
  group_id     UUID REFERENCES public.groups(id), -- if audience = 'group'
  is_pinned    BOOLEAN DEFAULT FALSE,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_announcements_audience  ON public.announcements(audience);
CREATE INDEX idx_announcements_published ON public.announcements(published_at);
CREATE INDEX idx_announcements_group     ON public.announcements(group_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE public.notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('assignment', 'quiz', 'grade', 'announcement', 'attendance', 'general')),
  reference_id UUID, -- ID of the related object
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user    ON public.notifications(user_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX idx_notifications_type    ON public.notifications(type);
CREATE INDEX idx_notifications_created ON public.notifications(created_at DESC);

-- ============================================================
-- FCM TOKENS (Firebase push notification tokens)
-- ============================================================
CREATE TABLE public.fcm_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  platform   TEXT DEFAULT 'web',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fcm_tokens_user  ON public.fcm_tokens(user_id);
CREATE INDEX idx_fcm_tokens_token ON public.fcm_tokens(token);

-- ============================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_schedules_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_assignments_updated_at
  BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_quizzes_updated_at
  BEFORE UPDATE ON public.quizzes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_fcm_tokens_updated_at
  BEFORE UPDATE ON public.fcm_tokens
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY — Enable on all tables
-- ============================================================
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_teachers     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fcm_tokens         ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER FUNCTION: Get current user role
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = (SELECT auth.uid());
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================================
-- RLS POLICIES — PROFILES
-- ============================================================
-- Everyone authenticated can read profiles
CREATE POLICY "profiles_select"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (TRUE);

-- Users can update their own profile
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Admins can insert/update/delete any profile
CREATE POLICY "profiles_admin_all"
  ON public.profiles FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — CLASSES
-- ============================================================
CREATE POLICY "classes_select"
  ON public.classes FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "classes_admin_write"
  ON public.classes FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — SUBJECTS
-- ============================================================
CREATE POLICY "subjects_select"
  ON public.subjects FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "subjects_admin_write"
  ON public.subjects FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — GROUPS
-- ============================================================
CREATE POLICY "groups_select"
  ON public.groups FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "groups_admin_write"
  ON public.groups FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — GROUP_MEMBERS
-- ============================================================
CREATE POLICY "group_members_select"
  ON public.group_members FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "group_members_admin_write"
  ON public.group_members FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — GROUP_TEACHERS
-- ============================================================
CREATE POLICY "group_teachers_select"
  ON public.group_teachers FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "group_teachers_admin_write"
  ON public.group_teachers FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — SCHEDULES
-- ============================================================
CREATE POLICY "schedules_select"
  ON public.schedules FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "schedules_admin_write"
  ON public.schedules FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================
-- RLS POLICIES — ATTENDANCE SESSIONS
-- ============================================================
CREATE POLICY "att_sessions_select"
  ON public.attendance_sessions FOR SELECT
  TO authenticated USING (TRUE);

-- Teachers can create sessions for their groups
CREATE POLICY "att_sessions_teacher_insert"
  ON public.attendance_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher') AND
    (SELECT auth.uid()) = teacher_id
  );

CREATE POLICY "att_sessions_teacher_update"
  ON public.attendance_sessions FOR UPDATE
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = teacher_id)
  );

-- ============================================================
-- RLS POLICIES — ATTENDANCE RECORDS
-- ============================================================
CREATE POLICY "att_records_select"
  ON public.attendance_records FOR SELECT
  TO authenticated USING (TRUE);

CREATE POLICY "att_records_teacher_write"
  ON public.attendance_records FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() IN ('admin', 'teacher'));

CREATE POLICY "att_records_teacher_update"
  ON public.attendance_records FOR UPDATE
  TO authenticated
  USING (public.get_my_role() IN ('admin', 'teacher'));

-- ============================================================
-- RLS POLICIES — ASSIGNMENTS
-- ============================================================
-- Students see only assignments for groups they're in
CREATE POLICY "assignments_student_select"
  ON public.assignments FOR SELECT
  TO authenticated
  USING (
    is_published = TRUE AND (
      public.get_my_role() IN ('admin', 'teacher') OR
      EXISTS (
        SELECT 1 FROM public.group_members gm
        WHERE gm.group_id = assignments.group_id
          AND gm.student_id = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "assignments_teacher_write"
  ON public.assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher') AND
    (SELECT auth.uid()) = teacher_id
  );

CREATE POLICY "assignments_teacher_update"
  ON public.assignments FOR UPDATE
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = teacher_id)
  );

CREATE POLICY "assignments_teacher_delete"
  ON public.assignments FOR DELETE
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = teacher_id)
  );

-- ============================================================
-- RLS POLICIES — SUBMISSIONS
-- ============================================================
CREATE POLICY "submissions_student_select"
  ON public.submissions FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher') OR
    (SELECT auth.uid()) = student_id
  );

CREATE POLICY "submissions_student_insert"
  ON public.submissions FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = student_id);

CREATE POLICY "submissions_student_update"
  ON public.submissions FOR UPDATE
  TO authenticated
  USING (
    (public.get_my_role() IN ('admin', 'teacher')) OR
    ((SELECT auth.uid()) = student_id AND status = 'submitted')
  );

-- ============================================================
-- RLS POLICIES — NOTES
-- ============================================================
CREATE POLICY "notes_select"
  ON public.notes FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher') OR
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = notes.group_id
        AND gm.student_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "notes_teacher_write"
  ON public.notes FOR ALL
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = teacher_id)
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher') AND
    (SELECT auth.uid()) = teacher_id
  );

-- ============================================================
-- RLS POLICIES — QUIZZES
-- ============================================================
CREATE POLICY "quizzes_select"
  ON public.quizzes FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher') OR
    (
      is_published = TRUE AND
      EXISTS (
        SELECT 1 FROM public.group_members gm
        WHERE gm.group_id = quizzes.group_id
          AND gm.student_id = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "quizzes_teacher_write"
  ON public.quizzes FOR ALL
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = created_by)
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher')
  );

-- ============================================================
-- RLS POLICIES — QUESTIONS
-- ============================================================
CREATE POLICY "questions_select"
  ON public.questions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q WHERE q.id = questions.quiz_id
    )
  );

CREATE POLICY "questions_teacher_write"
  ON public.questions FOR ALL
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher')
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher')
  );

-- ============================================================
-- RLS POLICIES — QUIZ ATTEMPTS
-- ============================================================
CREATE POLICY "attempts_select"
  ON public.quiz_attempts FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher') OR
    (SELECT auth.uid()) = student_id
  );

CREATE POLICY "attempts_student_insert"
  ON public.quiz_attempts FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = student_id);

CREATE POLICY "attempts_student_update"
  ON public.quiz_attempts FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = student_id);

-- ============================================================
-- RLS POLICIES — QUIZ ANSWERS
-- ============================================================
CREATE POLICY "answers_select"
  ON public.quiz_answers FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher') OR
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_answers.attempt_id
        AND qa.student_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "answers_student_write"
  ON public.quiz_answers FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_answers.attempt_id
        AND qa.student_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_answers.attempt_id
        AND qa.student_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- RLS POLICIES — GRADES
-- ============================================================
CREATE POLICY "grades_select"
  ON public.grades FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() IN ('admin', 'teacher') OR
    (SELECT auth.uid()) = student_id
  );

CREATE POLICY "grades_teacher_write"
  ON public.grades FOR ALL
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = teacher_id)
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher')
  );

-- ============================================================
-- RLS POLICIES — ANNOUNCEMENTS
-- ============================================================
CREATE POLICY "announcements_select"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    audience = 'all' OR
    (audience = 'teachers' AND public.get_my_role() = 'teacher') OR
    (audience = 'students' AND public.get_my_role() = 'student') OR
    (
      audience = 'group' AND
      EXISTS (
        SELECT 1 FROM public.group_members gm
        WHERE gm.group_id = announcements.group_id
          AND gm.student_id = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "announcements_write"
  ON public.announcements FOR ALL
  TO authenticated
  USING (
    public.get_my_role() = 'admin' OR
    (public.get_my_role() = 'teacher' AND (SELECT auth.uid()) = created_by)
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'teacher')
  );

-- ============================================================
-- RLS POLICIES — NOTIFICATIONS
-- ============================================================
CREATE POLICY "notifications_own"
  ON public.notifications FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Allow admins/system to insert notifications for any user
CREATE POLICY "notifications_admin_insert"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() IN ('admin', 'teacher'));

-- ============================================================
-- RLS POLICIES — FCM TOKENS
-- ============================================================
CREATE POLICY "fcm_own"
  ON public.fcm_tokens FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ============================================================
-- STORAGE BUCKETS (Run in Supabase Dashboard > Storage)
-- ============================================================
-- Uncomment and run these if using Supabase CLI:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('assignments', 'assignments', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('submissions', 'submissions', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('notes', 'notes', false);

-- >>> END MIGRATION: C:\Users\modym\educational-center\supabase\migrations\001_initial_schema.sql <<<


-- >>> START MIGRATION: C:\Users\modym\educational-center\supabase\migrations\002_financial_tables.sql <<<

-- ============================================================
-- Educational Center PWA — Financials & Payroll Tables
-- Run this in your Supabase SQL Editor AFTER 001_initial_schema.sql
-- ============================================================

-- ============================================================
-- PAYMENTS (Student fee payments & tuition tracking)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  amount         NUMERIC(10,2) NOT NULL,
  due_date       TIMESTAMPTZ NOT NULL,
  payment_date   TIMESTAMPTZ,
  status         TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid', 'unpaid', 'overdue')),
  payment_method TEXT CHECK (payment_method IN ('cash', 'card', 'bank_transfer', 'online')),
  receipt_no     TEXT UNIQUE NOT NULL,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_student  ON public.payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status   ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_due_date ON public.payments(due_date);

-- Trigger for payments updated_at
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- PAYROLL (Teacher & Staff salary payouts)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payroll (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  base_salary  NUMERIC(10,2) NOT NULL,
  bonus        NUMERIC(10,2) DEFAULT 0,
  deductions   NUMERIC(10,2) DEFAULT 0,
  net_salary   NUMERIC(10,2) NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('processed', 'pending')),
  payment_date TIMESTAMPTZ,
  period       TEXT NOT NULL, -- e.g. "July 2026"
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payroll_staff  ON public.payroll(staff_id);
CREATE INDEX IF NOT EXISTS idx_payroll_status ON public.payroll(status);
CREATE INDEX IF NOT EXISTS idx_payroll_period ON public.payroll(period);

-- Trigger for payroll updated_at
CREATE TRIGGER trg_payroll_updated_at
  BEFORE UPDATE ON public.payroll
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY — PAYMENTS & PAYROLL
-- ============================================================
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll  ENABLE ROW LEVEL SECURITY;

-- Payments RLS
CREATE POLICY "payments_admin_all"
  ON public.payments FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "payments_student_select"
  ON public.payments FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = student_id);

-- Payroll RLS
CREATE POLICY "payroll_admin_all"
  ON public.payroll FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "payroll_staff_select"
  ON public.payroll FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = staff_id);

-- >>> END MIGRATION: C:\Users\modym\educational-center\supabase\migrations\002_financial_tables.sql <<<


-- >>> START MIGRATION: C:\Users\modym\educational-center\supabase\migrations\003_allow_direct_profiles.sql <<<

-- ============================================================
-- Educational Center PWA — Migration 003: Direct Profile Creation
-- Allows admins to create student/teacher profiles directly without
-- triggering Supabase Auth email rate limits.
-- ============================================================

-- 1. Drop foreign key constraint to auth.users if it exists
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. Ensure id has default gen_random_uuid()
ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 3. Grant full table permissions on public.profiles to authenticated users
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- >>> END MIGRATION: C:\Users\modym\educational-center\supabase\migrations\003_allow_direct_profiles.sql <<<


-- >>> START MIGRATION: C:\Users\modym\educational-center\supabase\migrations\004_finance_operations.sql <<<

/* 
  Finance Operations Update
  1. New 'expenses' table for operational costs
  2. Updates to 'payments' for billing (discounts, installments)
  3. Updates to 'payroll' for commissions
*/

-- 1. Create expenses table
CREATE TABLE expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  category text NOT NULL CHECK (category IN ('utilities', 'rent', 'marketing', 'supplies', 'maintenance', 'other')),
  date date NOT NULL DEFAULT CURRENT_DATE,
  recorded_by uuid REFERENCES auth.users(id) NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage expenses"
  ON expenses FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 2. Update payments table
ALTER TABLE payments 
  ADD COLUMN IF NOT EXISTS discount_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_installment boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS due_date date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'overdue'));

-- 3. Update payroll table
ALTER TABLE payroll
  ADD COLUMN IF NOT EXISTS commission_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payroll_type text DEFAULT 'fixed_salary' CHECK (payroll_type IN ('fixed_salary', 'commission_based'));

-- >>> END MIGRATION: C:\Users\modym\educational-center\supabase\migrations\004_finance_operations.sql <<<


-- >>> START MIGRATION: C:\Users\modym\educational-center\supabase\migrations\005_arabic_quest_schema.sql <<<

-- ============================================================
-- ARABIC QUEST DATABASE SCHEMA
-- Migration 005: Arabic Quest Language Learning Platform
-- ============================================================

-- Extend profiles table for Arabic Quest
ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS student_category TEXT CHECK (student_category IN ('bayan_center', 'external')) DEFAULT 'external',
  ADD COLUMN IF NOT EXISTS preferred_language TEXT CHECK (preferred_language IN ('zh', 'ar', 'en')) DEFAULT 'zh',
  ADD COLUMN IF NOT EXISTS xp_total INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_active_date DATE,
  ADD COLUMN IF NOT EXISTS subscription_status TEXT CHECK (subscription_status IN ('active', 'expired', 'cancelled', 'free')) DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ;

-- ============================================================
-- SUBSCRIPTION PLANS
-- ============================================================
CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_zh TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_zh TEXT,
  price_per_month DECIMAL(10,2),
  duration_months INTEGER NOT NULL DEFAULT 1,
  features JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- COURSES
-- ============================================================
CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_zh TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_zh TEXT NOT NULL DEFAULT '',
  description_ar TEXT NOT NULL DEFAULT '',
  course_type TEXT NOT NULL CHECK (course_type IN ('modern_standard_arabic', 'egyptian_arabic')),
  thumbnail_url TEXT,
  is_published BOOLEAN DEFAULT FALSE,
  content_access TEXT NOT NULL DEFAULT 'free' CHECK (content_access IN ('free', 'premium')),
  sort_order INTEGER DEFAULT 0,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- COURSE LEVELS
-- ============================================================
CREATE TABLE IF NOT EXISTS course_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  level_number INTEGER NOT NULL,
  title_zh TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_zh TEXT DEFAULT '',
  is_published BOOLEAN DEFAULT FALSE,
  xp_reward INTEGER DEFAULT 100,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(course_id, level_number)
);

-- ============================================================
-- MODULES
-- ============================================================
CREATE TABLE IF NOT EXISTS modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level_id UUID NOT NULL REFERENCES course_levels(id) ON DELETE CASCADE,
  module_number INTEGER NOT NULL,
  title_zh TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_zh TEXT DEFAULT '',
  is_published BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(level_id, module_number)
);

-- ============================================================
-- LESSONS
-- ============================================================
CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  title_zh TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  content_access TEXT NOT NULL DEFAULT 'free' CHECK (content_access IN ('free', 'premium')),
  xp_reward INTEGER DEFAULT 10,
  estimated_minutes INTEGER DEFAULT 10,
  is_published BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(module_id, lesson_number)
);

-- ============================================================
-- LESSON CONTENT BLOCKS
-- ============================================================
CREATE TABLE IF NOT EXISTS lesson_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  block_type TEXT NOT NULL CHECK (block_type IN ('text_zh', 'text_ar', 'vocabulary', 'audio', 'video', 'image', 'example_sentence')),
  content JSONB NOT NULL DEFAULT '{}',
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- content JSONB structure by type:
-- text_zh: { "text": "...", "size": "normal|large" }
-- text_ar: { "text": "...", "transliteration": "..." }
-- vocabulary: { "arabic": "...", "chinese": "...", "transliteration": "...", "audio_url": "..." }
-- audio: { "url": "...", "duration_seconds": 30, "transcript_ar": "...", "transcript_zh": "..." }
-- video: { "url": "...", "thumbnail_url": "...", "duration_seconds": 120 }
-- image: { "url": "...", "caption_zh": "...", "alt": "..." }
-- example_sentence: { "arabic": "...", "chinese": "...", "transliteration": "..." }

-- ============================================================
-- EXERCISES
-- ============================================================
CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  exercise_type TEXT NOT NULL CHECK (exercise_type IN ('multiple_choice', 'matching', 'fill_blank', 'sentence_order', 'translation', 'listening', 'flashcard')),
  title_zh TEXT NOT NULL DEFAULT '',
  instructions_zh TEXT NOT NULL DEFAULT '',
  xp_reward INTEGER DEFAULT 5,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXERCISE QUESTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS exercise_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  question_data JSONB NOT NULL DEFAULT '{}',
  -- For multiple_choice: { "question_zh": "...", "question_ar": "...", "correct_index": 0, "explanation_zh": "..." }
  -- For matching: { "pairs": [{"left": "...", "right": "..."}, ...] }
  -- For fill_blank: { "sentence_ar": "...", "blank_positions": [2], "answers": ["..."] }
  -- For sentence_order: { "words": ["...", "..."], "correct_order": [2, 0, 1] }
  -- For translation: { "source_zh": "...", "target_ar": "...", "acceptable_answers": ["..."] }
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXERCISE OPTIONS (for multiple choice)
-- ============================================================
CREATE TABLE IF NOT EXISTS exercise_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exercise_questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  option_text_zh TEXT,
  is_correct BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0
);

-- ============================================================
-- STUDENT ANSWERS
-- ============================================================
CREATE TABLE IF NOT EXISTS student_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES exercise_questions(id) ON DELETE CASCADE,
  answer_data JSONB NOT NULL DEFAULT '{}',
  is_correct BOOLEAN,
  xp_earned INTEGER DEFAULT 0,
  answered_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, question_id)
);

-- ============================================================
-- LESSON PROGRESS
-- ============================================================
CREATE TABLE IF NOT EXISTS lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  is_completed BOOLEAN DEFAULT FALSE,
  score INTEGER DEFAULT 0,
  max_score INTEGER DEFAULT 0,
  xp_earned INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(student_id, lesson_id)
);

-- ============================================================
-- COURSE PROGRESS
-- ============================================================
CREATE TABLE IF NOT EXISTS course_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  current_level_id UUID REFERENCES course_levels(id),
  lessons_completed INTEGER DEFAULT 0,
  total_xp_earned INTEGER DEFAULT 0,
  percentage_complete DECIMAL(5,2) DEFAULT 0,
  last_activity_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, course_id)
);

-- ============================================================
-- COURSE ENROLLMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS course_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_by UUID REFERENCES profiles(id),
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE,
  UNIQUE(student_id, course_id)
);

-- ============================================================
-- XP TRANSACTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_id UUID, -- lesson_id, achievement_id, etc.
  reference_type TEXT, -- 'lesson', 'achievement', 'challenge', 'streak'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- LEARNING STREAKS
-- ============================================================
CREATE TABLE IF NOT EXISTS learning_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  streak_date DATE NOT NULL,
  lessons_completed INTEGER DEFAULT 0,
  xp_earned INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, streak_date)
);

-- ============================================================
-- ACHIEVEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_zh TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_zh TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '🏆',
  category TEXT NOT NULL CHECK (category IN ('streak', 'lessons', 'xp', 'accuracy', 'challenge', 'general')),
  xp_reward INTEGER DEFAULT 50,
  requirement_type TEXT NOT NULL, -- 'streak_days', 'lessons_count', 'xp_total', 'accuracy_percent'
  requirement_value INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDENT ACHIEVEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS student_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, achievement_id)
);

-- ============================================================
-- WEEKLY CHALLENGES
-- ============================================================
CREATE TABLE IF NOT EXISTS weekly_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_zh TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  description_zh TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  xp_reward INTEGER DEFAULT 200,
  challenge_type TEXT DEFAULT 'lessons_count', -- 'lessons_count', 'xp_earned', 'accuracy'
  target_value INTEGER DEFAULT 5,
  is_active BOOLEAN DEFAULT FALSE,
  winner_id UUID REFERENCES profiles(id),
  winner_announced_at TIMESTAMPTZ,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CHALLENGE PARTICIPATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS challenge_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID NOT NULL REFERENCES weekly_challenges(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  score INTEGER DEFAULT 0,
  rank INTEGER,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(challenge_id, student_id)
);

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('active', 'expired', 'cancelled', 'free')),
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  activated_by UUID REFERENCES profiles(id), -- admin who activated
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_lessons_module_id ON lessons(module_id);
CREATE INDEX IF NOT EXISTS idx_modules_level_id ON modules(level_id);
CREATE INDEX IF NOT EXISTS idx_course_levels_course_id ON course_levels(course_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_student ON lesson_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson ON lesson_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_course_progress_student ON course_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_xp_transactions_student ON xp_transactions(student_id);
CREATE INDEX IF NOT EXISTS idx_student_achievements_student ON student_achievements(student_id);
CREATE INDEX IF NOT EXISTS idx_learning_streaks_student ON learning_streaks(student_id);
CREATE INDEX IF NOT EXISTS idx_challenge_participations_challenge ON challenge_participations(challenge_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_student ON course_enrollments(student_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Courses: publicly viewable if published
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published courses visible to all authenticated users" ON courses
  FOR SELECT TO authenticated USING (is_published = TRUE OR 
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage courses" ON courses
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Course levels
ALTER TABLE course_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published levels visible to authenticated users" ON course_levels
  FOR SELECT TO authenticated USING (is_published = TRUE OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage course levels" ON course_levels
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Modules
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published modules visible to authenticated users" ON modules
  FOR SELECT TO authenticated USING (is_published = TRUE OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage modules" ON modules
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Lessons
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Free lessons visible to all authenticated" ON lessons
  FOR SELECT TO authenticated USING (
    (is_published = TRUE AND content_access = 'free') OR
    -- Premium: student has active subscription or is bayan student
    (is_published = TRUE AND content_access = 'premium' AND EXISTS(
      SELECT 1 FROM profiles WHERE id = auth.uid() AND 
      (subscription_status = 'active' OR student_category = 'bayan_center')
    )) OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "Admins can manage lessons" ON lessons
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Lesson progress: students own their own data
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own progress" ON lesson_progress
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Students can insert own progress" ON lesson_progress
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());
CREATE POLICY "Students can update own progress" ON lesson_progress
  FOR UPDATE TO authenticated USING (student_id = auth.uid());

-- Course progress
ALTER TABLE course_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own course progress" ON course_progress
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Students can manage own course progress" ON course_progress
  FOR ALL TO authenticated USING (student_id = auth.uid());

-- XP Transactions
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own XP" ON xp_transactions
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "System can insert XP" ON xp_transactions
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

-- Student achievements
ALTER TABLE student_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own achievements" ON student_achievements
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Students can earn achievements" ON student_achievements
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

-- Achievements (public read)
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view achievements" ON achievements
  FOR SELECT TO authenticated USING (is_active = TRUE);
CREATE POLICY "Admins can manage achievements" ON achievements
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Weekly challenges
ALTER TABLE weekly_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active challenges visible to all" ON weekly_challenges
  FOR SELECT TO authenticated USING (is_active = TRUE OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage challenges" ON weekly_challenges
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Challenge participations
ALTER TABLE challenge_participations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants can view challenge rankings" ON challenge_participations
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Students can join challenges" ON challenge_participations
  FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());
CREATE POLICY "Students can update own participation" ON challenge_participations
  FOR UPDATE TO authenticated USING (student_id = auth.uid());

-- Course enrollments
ALTER TABLE course_enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own enrollments" ON course_enrollments
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage enrollments" ON course_enrollments
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Subscriptions
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view own subscription" ON subscriptions
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can manage subscriptions" ON subscriptions
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Subscription plans (public read)
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active plans" ON subscription_plans
  FOR SELECT TO authenticated USING (is_active = TRUE);
CREATE POLICY "Admins can manage plans" ON subscription_plans
  FOR ALL TO authenticated USING (
    EXISTS(SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- SEED DATA: Default Achievements
-- ============================================================
INSERT INTO achievements (title_zh, title_ar, title_en, description_zh, icon, category, xp_reward, requirement_type, requirement_value) VALUES
  ('初学者', 'المبتدئ', 'Beginner', '完成第一节课！', '🌟', 'lessons', 25, 'lessons_count', 1),
  ('努力学生', 'الطالب المجتهد', 'Dedicated Student', '完成10节课', '📚', 'lessons', 100, 'lessons_count', 10),
  ('学习达人', 'المتفوق', 'Learning Master', '完成50节课', '🎓', 'lessons', 500, 'lessons_count', 50),
  ('三日连击', 'ثلاثة أيام متواصلة', '3-Day Streak', '连续学习3天', '🔥', 'streak', 50, 'streak_days', 3),
  ('一周坚持', 'أسبوع من الالتزام', '7-Day Streak', '连续学习7天', '💪', 'streak', 150, 'streak_days', 7),
  ('月度冠军', 'بطل الشهر', 'Monthly Champion', '连续学习30天', '👑', 'streak', 500, 'streak_days', 30),
  ('经验新手', 'المبتدئ في الخبرة', 'XP Starter', '获得100经验值', '⭐', 'xp', 25, 'xp_total', 100),
  ('经验达人', 'خبير المكافآت', 'XP Expert', '获得1000经验值', '🌙', 'xp', 100, 'xp_total', 1000),
  ('阿语之星', 'نجم العربية', 'Arabic Star', '获得5000经验值', '🌙', 'xp', 300, 'xp_total', 5000)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SEED DATA: Sample Courses
-- ============================================================
INSERT INTO courses (title_zh, title_ar, title_en, description_zh, description_ar, course_type, is_published, content_access, sort_order) VALUES
  (
    '现代标准阿拉伯语',
    'العربية الفصحى',
    'Modern Standard Arabic',
    '学习现代标准阿拉伯语，适合正式场合和书面交流。从字母表开始，逐步掌握日常会话和语法规则。',
    'تعلم العربية الفصحى المستخدمة في الإعلام والأدب والتواصل الرسمي',
    'modern_standard_arabic',
    TRUE,
    'free',
    1
  ),
  (
    '埃及方言阿拉伯语',
    'العامية المصرية',
    'Egyptian Arabic',
    '学习埃及方言，这是中东地区最广泛使用的阿拉伯语方言，适合日常生活交流。',
    'تعلم العامية المصرية، الأكثر انتشاراً في العالم العربي',
    'egyptian_arabic',
    TRUE,
    'free',
    2
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- SEED DATA: Level 1 for Modern Standard Arabic
-- ============================================================
-- (Course levels and modules will reference the courses above)
-- Get the MSA course ID dynamically
DO $$
DECLARE
  msa_course_id UUID;
  level1_id UUID;
  module1_id UUID;
  module2_id UUID;
  lesson1_id UUID;
  lesson2_id UUID;
BEGIN
  SELECT id INTO msa_course_id FROM courses WHERE course_type = 'modern_standard_arabic' LIMIT 1;
  
  IF msa_course_id IS NULL THEN
    RETURN;
  END IF;

  -- Level 1
  INSERT INTO course_levels (course_id, level_number, title_zh, title_ar, title_en, description_zh, is_published, xp_reward)
  VALUES (msa_course_id, 1, '第一级：入门基础', 'المستوى الأول: الأساسيات', 'Level 1: Foundations', '学习阿拉伯字母和基础发音', TRUE, 200)
  ON CONFLICT DO NOTHING
  RETURNING id INTO level1_id;

  IF level1_id IS NULL THEN
    SELECT id INTO level1_id FROM course_levels WHERE course_id = msa_course_id AND level_number = 1;
  END IF;

  -- Module 1
  INSERT INTO modules (level_id, module_number, title_zh, title_ar, title_en, is_published)
  VALUES (level1_id, 1, '第一单元：阿拉伯字母', 'الوحدة الأولى: الحروف العربية', 'Unit 1: Arabic Alphabet', TRUE)
  ON CONFLICT DO NOTHING
  RETURNING id INTO module1_id;

  IF module1_id IS NULL THEN
    SELECT id INTO module1_id FROM modules WHERE level_id = level1_id AND module_number = 1;
  END IF;

  -- Lesson 1
  INSERT INTO lessons (module_id, lesson_number, title_zh, title_ar, title_en, content_access, xp_reward, estimated_minutes, is_published)
  VALUES (module1_id, 1, '第1课：认识阿拉伯字母', 'الدرس الأول: مقدمة إلى الحروف', 'Lesson 1: Introduction to Arabic Letters', 'free', 20, 15, TRUE)
  ON CONFLICT DO NOTHING
  RETURNING id INTO lesson1_id;

  IF lesson1_id IS NULL THEN
    SELECT id INTO lesson1_id FROM lessons WHERE module_id = module1_id AND lesson_number = 1;
  END IF;

  -- Lesson 1 Content
  INSERT INTO lesson_content (lesson_id, block_type, content, sort_order) VALUES
    (lesson1_id, 'text_zh', '{"text": "阿拉伯语有28个字母，书写方向从右到左。让我们认识前几个字母！", "size": "normal"}', 1),
    (lesson1_id, 'vocabulary', '{"arabic": "أ", "chinese": "阿利夫 (A音)", "transliteration": "Alif", "audio_url": ""}', 2),
    (lesson1_id, 'vocabulary', '{"arabic": "ب", "chinese": "巴 (B音)", "transliteration": "Ba", "audio_url": ""}', 3),
    (lesson1_id, 'vocabulary', '{"arabic": "ت", "chinese": "塔 (T音)", "transliteration": "Ta", "audio_url": ""}', 4),
    (lesson1_id, 'vocabulary', '{"arabic": "ث", "chinese": "萨 (Th音)", "transliteration": "Tha", "audio_url": ""}', 5),
    (lesson1_id, 'text_zh', '{"text": "💡 小贴士：阿拉伯字母根据在单词中的位置（开头、中间、结尾、独立）有不同的书写形式。", "size": "normal"}', 6)
  ON CONFLICT DO NOTHING;

  -- Lesson 2
  INSERT INTO lessons (module_id, lesson_number, title_zh, title_ar, title_en, content_access, xp_reward, estimated_minutes, is_published)
  VALUES (module1_id, 2, '第2课：问候语', 'الدرس الثاني: التحيات', 'Lesson 2: Greetings', 'free', 20, 10, TRUE)
  ON CONFLICT DO NOTHING
  RETURNING id INTO lesson2_id;

  IF lesson2_id IS NULL THEN
    SELECT id INTO lesson2_id FROM lessons WHERE module_id = module1_id AND lesson_number = 2;
  END IF;

  -- Lesson 2 Content
  INSERT INTO lesson_content (lesson_id, block_type, content, sort_order) VALUES
    (lesson2_id, 'text_zh', '{"text": "学习阿拉伯语中最重要的问候语，这些在日常生活中非常常用！", "size": "normal"}', 1),
    (lesson2_id, 'vocabulary', '{"arabic": "السلام عليكم", "chinese": "你好/愿你平安", "transliteration": "As-salamu alaykum", "audio_url": ""}', 2),
    (lesson2_id, 'vocabulary', '{"arabic": "وعليكم السلام", "chinese": "你也平安（回应）", "transliteration": "Wa alaykum as-salam", "audio_url": ""}', 3),
    (lesson2_id, 'vocabulary', '{"arabic": "مرحبا", "chinese": "你好", "transliteration": "Marhaba", "audio_url": ""}', 4),
    (lesson2_id, 'vocabulary', '{"arabic": "شكرا", "chinese": "谢谢", "transliteration": "Shukran", "audio_url": ""}', 5),
    (lesson2_id, 'vocabulary', '{"arabic": "من فضلك", "chinese": "请", "transliteration": "Min fadlak", "audio_url": ""}', 6),
    (lesson2_id, 'example_sentence', '{"arabic": "السلام عليكم، كيف حالك؟", "chinese": "你好，你怎么样？", "transliteration": "As-salamu alaykum, kayfa halak?"}', 7)
  ON CONFLICT DO NOTHING;

  -- Module 2
  INSERT INTO modules (level_id, module_number, title_zh, title_ar, title_en, is_published)
  VALUES (level1_id, 2, '第二单元：数字与颜色', 'الوحدة الثانية: الأرقام والألوان', 'Unit 2: Numbers & Colors', TRUE)
  ON CONFLICT DO NOTHING
  RETURNING id INTO module2_id;

END $$;

-- ============================================================
-- SUBSCRIPTION PLANS SEED
-- ============================================================
INSERT INTO subscription_plans (name_zh, name_ar, name_en, description_zh, duration_months, features, is_active) VALUES
  ('基础月订阅', 'الاشتراك الشهري الأساسي', 'Basic Monthly', '访问所有基础和高级内容', 1, '["所有课程", "无限练习", "进度跟踪"]', TRUE),
  ('季度订阅', 'الاشتراك الفصلي', 'Quarterly', '三个月完整访问', 3, '["所有课程", "无限练习", "进度跟踪", "优先支持"]', TRUE),
  ('年度订阅', 'الاشتراک السنوي', 'Annual', '一年完整访问，最优惠价格', 12, '["所有课程", "无限练习", "进度跟踪", "优先支持", "独家内容"]', TRUE)
ON CONFLICT DO NOTHING;

-- >>> END MIGRATION: C:\Users\modym\educational-center\supabase\migrations\005_arabic_quest_schema.sql <<<


-- >>> START MIGRATION: C:\Users\modym\educational-center\supabase\migrations\006_arabic_quest_helpers.sql <<<

-- ============================================================
-- Migration 006: Arabic Quest Helper Functions & Fixes
-- Run this in Supabase SQL Editor after migration 005
-- ============================================================

-- ── XP Increment Function ─────────────────────────────────────────────────────
-- Called by LessonPage.tsx via supabase.rpc('increment_xp', ...)
CREATE OR REPLACE FUNCTION increment_xp(user_id UUID, xp_amount INTEGER)
RETURNS void AS $$
  UPDATE profiles
  SET xp_total = COALESCE(xp_total, 0) + xp_amount
  WHERE id = user_id;
$$ LANGUAGE sql SECURITY DEFINER;

-- ── Streak Update Function ────────────────────────────────────────────────────
-- Called when a student completes a lesson
CREATE OR REPLACE FUNCTION update_learning_streak(p_user_id UUID)
RETURNS void AS $$
DECLARE
  today DATE := CURRENT_DATE;
  last_activity DATE;
  current_streak INTEGER;
BEGIN
  SELECT last_activity_date, streak_days
  INTO last_activity, current_streak
  FROM learning_streaks
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    -- First time - create streak record
    INSERT INTO learning_streaks (user_id, streak_days, last_activity_date, longest_streak)
    VALUES (p_user_id, 1, today, 1)
    ON CONFLICT (user_id) DO NOTHING;
  ELSIF last_activity = today THEN
    -- Already logged today, no change
    NULL;
  ELSIF last_activity = today - INTERVAL '1 day' THEN
    -- Consecutive day - increment streak
    UPDATE learning_streaks
    SET
      streak_days = streak_days + 1,
      last_activity_date = today,
      longest_streak = GREATEST(longest_streak, streak_days + 1)
    WHERE user_id = p_user_id;
  ELSE
    -- Streak broken - reset to 1
    UPDATE learning_streaks
    SET streak_days = 1, last_activity_date = today
    WHERE user_id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ── Ensure profiles table has AQ columns ─────────────────────────────────────
-- (Safe: adds columns only if they don't exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'student_category') THEN
    ALTER TABLE profiles ADD COLUMN student_category TEXT CHECK (student_category IN ('bayan_center', 'external'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'preferred_language') THEN
    ALTER TABLE profiles ADD COLUMN preferred_language TEXT DEFAULT 'zh' CHECK (preferred_language IN ('zh', 'ar', 'en'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'xp_total') THEN
    ALTER TABLE profiles ADD COLUMN xp_total INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
    ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'bio') THEN
    ALTER TABLE profiles ADD COLUMN bio TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_active') THEN
    ALTER TABLE profiles ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
  END IF;
END $$;

-- ── Enroll bayan_center students automatically ────────────────────────────────
-- Function to auto-enroll a bayan_center student in all published free courses
CREATE OR REPLACE FUNCTION auto_enroll_bayan_student(p_user_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO course_enrollments (user_id, course_id, is_active)
  SELECT p_user_id, id, TRUE
  FROM courses
  WHERE is_published = TRUE
  ON CONFLICT (user_id, course_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ── Grant execute permissions ─────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION increment_xp(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION update_learning_streak(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION auto_enroll_bayan_student(UUID) TO authenticated;

-- >>> END MIGRATION: C:\Users\modym\educational-center\supabase\migrations\006_arabic_quest_helpers.sql <<<


-- ── Auto-create profile with Arabic Quest fields ──────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id, email, full_name, role, student_category, preferred_language, xp_total, subscription_status
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
    COALESCE(NEW.raw_user_meta_data->>'student_category', 'external'),
    COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'zh'),
    0,
    CASE 
      WHEN NEW.raw_user_meta_data->>'student_category' = 'bayan_center' THEN 'active'
      ELSE 'free'
    END
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = EXCLUDED.full_name;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
