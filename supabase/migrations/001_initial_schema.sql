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
