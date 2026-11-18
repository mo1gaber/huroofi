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
