// ============================================================
// Core TypeScript Types for Educational Center PWA
// ============================================================

export type UserRole = 'admin' | 'teacher' | 'student';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export type QuestionType = 'multiple_choice' | 'true_false';

export type QuizAttemptStatus = 'in_progress' | 'submitted' | 'timed_out';

export type SubmissionStatus = 'submitted' | 'graded' | 'late';

export type AnnouncementAudience = 'all' | 'teachers' | 'students' | 'group';

export type NotificationType = 'assignment' | 'quiz' | 'grade' | 'announcement' | 'attendance' | 'general';

export type GradeType = 'midterm' | 'final' | 'quiz' | 'assignment' | 'participation' | 'other';

export type PaymentStatus = 'paid' | 'pending' | 'unpaid' | 'overdue';

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'online';

export type PayrollStatus = 'processed' | 'pending';

export type ExpenseCategory = 'utilities' | 'rent' | 'marketing' | 'supplies' | 'maintenance' | 'other';

// ============================================================
// Profile
// ============================================================
export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
  phone?: string | null;
  date_of_birth?: string | null;
  address?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Class
// ============================================================
export interface Class {
  id: string;
  name: string;
  description?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Subject
// ============================================================
export interface Subject {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Group
// ============================================================
export interface Group {
  id: string;
  name: string;
  class_id?: string | null;
  subject_id?: string | null;
  academic_year: string;
  is_active: boolean;
  is_online?: boolean;
  session_price?: number;
  is_archived?: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  classes?: Class;
  subjects?: Subject;
  group_members?: GroupMember[];
  group_teachers?: GroupTeacher[];
}

// ============================================================
// Group Member / Teacher
// ============================================================
export interface GroupMember {
  id: string;
  group_id: string;
  student_id: string;
  enrolled_at: string;
  profiles?: Profile;
}

export interface GroupTeacher {
  id: string;
  group_id: string;
  teacher_id: string;
  assigned_at: string;
  profiles?: Profile;
}

// ============================================================
// Schedule
// ============================================================
export interface Schedule {
  id: string;
  group_id: string;
  day_of_week: number; // 0=Sun..6=Sat
  start_time: string;
  end_time: string;
  room?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  groups?: Group;
}

// ============================================================
// Attendance
// ============================================================
export interface AttendanceSession {
  id: string;
  group_id: string;
  teacher_id: string;
  session_date: string;
  notes?: string | null;
  created_at: string;
  groups?: Group;
  profiles?: Profile;
}

export interface AttendanceRecord {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  note?: string | null;
  created_at: string;
  profiles?: Profile;
  attendance_sessions?: AttendanceSession;
}

// ============================================================
// Assignment
// ============================================================
export interface Assignment {
  id: string;
  group_id: string;
  teacher_id: string;
  title: string;
  description?: string | null;
  file_url?: string | null;
  due_date?: string | null;
  max_score: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  groups?: Group;
  profiles?: Profile;
}

// ============================================================
// Submission
// ============================================================
export interface Submission {
  id: string;
  assignment_id: string;
  student_id: string;
  content?: string | null;
  file_url?: string | null;
  score?: number | null;
  feedback?: string | null;
  status: SubmissionStatus;
  submitted_at: string;
  graded_at?: string | null;
  graded_by?: string | null;
  assignments?: Assignment;
  profiles?: Profile;
}

// ============================================================
// Notes (PDF)
// ============================================================
export interface Note {
  id: string;
  group_id: string;
  teacher_id: string;
  title: string;
  description?: string | null;
  file_url: string;
  created_at: string;
  groups?: Group;
  profiles?: Profile;
}

// ============================================================
// Quiz
// ============================================================
export interface Quiz {
  id: string;
  group_id: string;
  created_by: string;
  title: string;
  description?: string | null;
  time_limit?: number | null; // minutes
  max_attempts: number;
  start_date?: string | null;
  end_date?: string | null;
  is_published: boolean;
  show_results: boolean;
  created_at: string;
  updated_at: string;
  groups?: Group;
  questions?: Question[];
}

// ============================================================
// Question
// ============================================================
export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  quiz_id: string;
  question_text: string;
  question_type: QuestionType;
  options?: QuestionOption[] | null;
  correct_answer: string;
  points: number;
  order_index: number;
  created_at: string;
}

// ============================================================
// Quiz Attempt
// ============================================================
export interface QuizAttempt {
  id: string;
  quiz_id: string;
  student_id: string;
  started_at: string;
  submitted_at?: string | null;
  score?: number | null;
  total_points?: number | null;
  percentage?: number | null;
  status: QuizAttemptStatus;
  quizzes?: Quiz;
  profiles?: Profile;
  quiz_answers?: QuizAnswer[];
}

// ============================================================
// Quiz Answer
// ============================================================
export interface QuizAnswer {
  id: string;
  attempt_id: string;
  question_id: string;
  answer?: string | null;
  is_correct?: boolean | null;
  points_earned: number;
  questions?: Question;
}

// ============================================================
// Grade
// ============================================================
export interface Grade {
  id: string;
  student_id: string;
  group_id: string;
  teacher_id: string;
  grade_type: GradeType;
  title: string;
  score: number;
  max_score: number;
  notes?: string | null;
  published_at: string;
  created_at: string;
  profiles?: Profile;
  groups?: Group;
}

export interface PaymentTransaction {
  id: string;
  payment_id: string;
  amount: number;
  payment_method?: PaymentMethod | null;
  payment_date: string;
  recorded_by?: string;
  created_at: string;
}

// ============================================================
// Financial & Payroll Types
// ============================================================
export interface Payment {
  id: string;
  student_id: string;
  amount: number;
  remaining_amount?: number;
  discount_amount?: number;
  is_installment?: boolean;
  due_date?: string;
  payment_date?: string | null;
  status: PaymentStatus;
  payment_status?: PaymentStatus;
  payment_method?: PaymentMethod | null;
  receipt_no: string;
  title: string;
  notes?: string | null;
  created_at: string;
  profiles?: Profile;
  payment_transactions?: PaymentTransaction[];
}

export interface PayrollRecord {
  id: string;
  staff_id: string;
  role: UserRole;
  base_salary: number;
  bonus: number;
  deductions: number;
  net_salary: number;
  net_pay?: number;
  commission_amount?: number;
  payroll_type?: 'fixed_salary' | 'commission_based';
  status: PayrollStatus;
  payment_date?: string | null;
  period: string; // e.g. "July 2026"
  notes?: string | null;
  created_at: string;
  profiles?: Profile;
}

export interface FinancialSummary {
  totalRevenue: number;
  pendingPayments: number;
  totalSalaries: number;
  netProfit: number;
}

// ============================================================
// Announcement
// ============================================================
export interface Announcement {
  id: string;
  created_by: string;
  title: string;
  content: string;
  audience: AnnouncementAudience;
  group_id?: string | null;
  is_pinned: boolean;
  published_at: string;
  expires_at?: string | null;
  created_at: string;
  profiles?: Profile;
  groups?: Group;
}

// ============================================================
// Notification
// ============================================================
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: NotificationType;
  reference_id?: string | null;
  is_read: boolean;
  created_at: string;
}

// ============================================================
// FCM Token
// ============================================================
export interface FcmToken {
  id: string;
  user_id: string;
  token: string;
  platform: string;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Utility Types
// ============================================================
export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface ApiError {
  message: string;
  code?: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  totalGroups: number;
  pendingSubmissions: number;
  activeQuizzes: number;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  recorded_by: string;
  notes?: string;
  created_at: string;
}

// ============================================================
// Arabic Quest Extended Types
// ============================================================

export type StudentCategory = 'bayan_center' | 'external';
export type CourseType = 'modern_standard_arabic' | 'egyptian_arabic';
export type ContentAccessLevel = 'free' | 'premium';
export type LessonComponentType = 'vocabulary' | 'grammar' | 'exercise' | 'audio' | 'video' | 'flashcard' | 'quiz';
export type ExerciseType = 'multiple_choice' | 'matching' | 'fill_blank' | 'sentence_order' | 'translation' | 'listening';
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled' | 'free';
export type AchievementCategory = 'streak' | 'lessons' | 'xp' | 'accuracy' | 'challenge';

export interface ArabicQuestProfile extends Profile {
  student_category?: StudentCategory;
  preferred_language: 'zh' | 'ar' | 'en';
  xp_total: number;
  current_streak: number;
  longest_streak: number;
  last_active_date?: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at?: string;
}

export interface Course {
  id: string;
  title: string;
  title_zh: string;
  title_ar: string;
  description_zh: string;
  course_type: CourseType;
  level_count: number;
  is_published: boolean;
  thumbnail_url?: string;
  created_at: string;
}

export interface CourseLevel {
  id: string;
  course_id: string;
  level_number: number;
  title_zh: string;
  title_ar: string;
  description_zh: string;
  is_published: boolean;
  xp_reward: number;
}

export interface Module {
  id: string;
  level_id: string;
  module_number: number;
  title_zh: string;
  title_ar: string;
  is_published: boolean;
}

export interface Lesson {
  id: string;
  module_id: string;
  lesson_number: number;
  title_zh: string;
  title_ar: string;
  content_access: ContentAccessLevel;
  xp_reward: number;
  estimated_minutes: number;
  is_published: boolean;
}

export interface Achievement {
  id: string;
  title_zh: string;
  description_zh: string;
  icon: string;
  category: AchievementCategory;
  xp_reward: number;
  requirement_value: number;
}

export interface StudentAchievement {
  id: string;
  student_id: string;
  achievement_id: string;
  earned_at: string;
  achievement?: Achievement;
}

export interface WeeklyChallenge {
  id: string;
  title_zh: string;
  description_zh: string;
  start_date: string;
  end_date: string;
  xp_reward: number;
  is_active: boolean;
  winner_id?: string;
}

export interface LessonProgress {
  id: string;
  student_id: string;
  lesson_id: string;
  is_completed: boolean;
  score?: number;
  xp_earned: number;
  completed_at?: string;
}

export interface XPTransaction {
  id: string;
  student_id: string;
  amount: number;
  reason: string;
  created_at: string;
}
