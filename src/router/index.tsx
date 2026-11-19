import React, { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';

// ── Page Loader Fallback ──────────────────────────────────────────────────────
function PageLoader() {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ backgroundColor: '#060D09' }}
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: '#10B981', borderTopColor: 'transparent' }}
        />
        <p className="text-sm" style={{ color: '#6B7280' }}>جاري التحميل…</p>
      </div>
    </div>
  );
}

function L(C: React.LazyExoticComponent<React.ComponentType>) {
  return (
    <Suspense fallback={<PageLoader />}>
      <C />
    </Suspense>
  );
}

// ── Auth Pages ────────────────────────────────────────────────────────────────
const LoginPage          = lazy(() => import('../features/auth/LoginPage'));
const ForgotPasswordPage = lazy(() => import('../features/auth/ForgotPasswordPage'));
const ResetPasswordPage  = lazy(() => import('../features/auth/ResetPasswordPage'));
const RegisterPage       = lazy(() => import('../features/auth/RegisterPage'));

// ── Arabic Quest Admin Pages ──────────────────────────────────────────────────
const AQAdminDashboard = lazy(() => import('../features/arabic-quest-admin/AQAdminDashboard'));
const AQStudentsPage   = lazy(() => import('../features/arabic-quest-admin/AQStudentsPage'));
const AQChallengesPage = lazy(() => import('../features/arabic-quest-admin/AQChallengesPage'));
const AQCoursesPage    = lazy(() => import('../features/arabic-quest-admin/AQCoursesPage'));
const AQGamesPage      = lazy(() => import('../features/arabic-quest-admin/AQGamesPage'));
const AQGameEditorPage = lazy(() => import('../features/arabic-quest-admin/AQGameEditorPage'));

// ── Game Pages (Student) ──────────────────────────────────────────────────────
const GamesHubPage       = lazy(() => import('../features/games/GamesHubPage'));
const FlashcardGame      = lazy(() => import('../features/games/FlashcardGame'));
const MultipleChoiceGame = lazy(() => import('../features/games/MultipleChoiceGame'));
const WordOrderGame      = lazy(() => import('../features/games/WordOrderGame'));
const FillBlankGame      = lazy(() => import('../features/games/FillBlankGame'));
const ListeningGame      = lazy(() => import('../features/games/ListeningGame'));
const MemoryMatchGame    = lazy(() => import('../features/games/MemoryMatchGame'));

// ── Legacy Admin Pages ────────────────────────────────────────────────────────
const AdminDashboard         = lazy(() => import('../features/admin/AdminDashboard'));
const FinancialsPage         = lazy(() => import('../features/admin/FinancialsPage'));
const StudentsPage           = lazy(() => import('../features/admin/StudentsPage'));
const TeachersPage           = lazy(() => import('../features/admin/TeachersPage'));
const ClassesPage            = lazy(() => import('../features/admin/ClassesPage'));
const SubjectsPage           = lazy(() => import('../features/admin/SubjectsPage'));
const GroupsPage             = lazy(() => import('../features/admin/GroupsPage'));
const SchedulesPage          = lazy(() => import('../features/admin/SchedulesPage'));
const AttendancePage         = lazy(() => import('../features/admin/AttendancePage'));
const AssignmentsPage        = lazy(() => import('../features/admin/AssignmentsPage'));
const QuizzesPage            = lazy(() => import('../features/admin/QuizzesPage'));
const GradesPage             = lazy(() => import('../features/admin/GradesPage'));
const AnnouncementsPage      = lazy(() => import('../features/admin/AnnouncementsPage'));
const AnalyticsPage          = lazy(() => import('../features/admin/AnalyticsPage'));
const NotificationsPage      = lazy(() => import('../features/admin/NotificationsPage'));
const TeacherMonitoringPage  = lazy(() => import('../features/admin/TeacherMonitoringPage'));
const LectureMonitoringPage  = lazy(() => import('../features/admin/LectureMonitoringPage'));
const TeacherSalaryPage      = lazy(() => import('../features/admin/TeacherSalaryPage'));

// ── Teacher Pages ─────────────────────────────────────────────────────────────
const TeacherDashboard      = lazy(() => import('../features/teacher/TeacherDashboard'));
const TeacherAttendancePage = lazy(() => import('../features/teacher/TeacherAttendancePage'));
const TeacherNotesPage      = lazy(() => import('../features/teacher/TeacherNotesPage'));
const TeacherSchedulePage   = lazy(() => import('../features/teacher/TeacherSchedulePage'));

// ── Arabic Quest Student Pages ────────────────────────────────────────────────
const ArabicQuestDashboard = lazy(() => import('../features/student/StudentDashboard'));
const LearnPage            = lazy(() => import('../features/learn/LearnPage'));
const CoursePage           = lazy(() => import('../features/learn/CoursePage'));
const LessonPage           = lazy(() => import('../features/learn/LessonPage'));
const ChallengesPage       = lazy(() => import('../features/challenges/ChallengesPage'));
const ProgressPage         = lazy(() => import('../features/student/ProgressPage'));
const AQProfilePage        = lazy(() => import('../features/student/AQProfilePage'));

// ── Legacy Student Pages ──────────────────────────────────────────────────────
const StudentSchedulePage      = lazy(() => import('../features/student/StudentSchedulePage'));
const StudentAttendancePage    = lazy(() => import('../features/student/StudentAttendancePage'));
const StudentAssignmentsPage   = lazy(() => import('../features/student/StudentAssignmentsPage'));
const StudentQuizzesPage       = lazy(() => import('../features/student/StudentQuizzesPage'));
const StudentQuizTakePage      = lazy(() => import('../features/student/StudentQuizTakePage'));
const StudentGradesPage        = lazy(() => import('../features/student/StudentGradesPage'));
const StudentAnnouncementsPage = lazy(() => import('../features/student/StudentAnnouncementsPage'));
const StudentNotificationsPage = lazy(() => import('../features/student/StudentNotificationsPage'));
const StudentProfilePage       = lazy(() => import('../features/student/StudentProfilePage'));
const StudentNotesPage         = lazy(() => import('../features/student/StudentNotesPage'));

// ── Router ────────────────────────────────────────────────────────────────────
export const router = createBrowserRouter([
  // ── Public Auth ─────────────────────────────────────────────────────────────
  { path: '/login',           element: L(LoginPage),          errorElement: <ErrorBoundary /> },
  { path: '/register',        element: L(RegisterPage),       errorElement: <ErrorBoundary /> },
  { path: '/forgot-password', element: L(ForgotPasswordPage), errorElement: <ErrorBoundary /> },
  { path: '/reset-password',  element: L(ResetPasswordPage),  errorElement: <ErrorBoundary /> },

  // ── Arabic Quest Admin Routes ────────────────────────────────────────────────
  { path: '/admin',               element: <ProtectedRoute allowedRoles={['admin']}>{L(AQAdminDashboard)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },
  { path: '/admin/aq-students',   element: <ProtectedRoute allowedRoles={['admin']}>{L(AQStudentsPage)}</ProtectedRoute>,    errorElement: <ErrorBoundary /> },
  { path: '/admin/aq-challenges', element: <ProtectedRoute allowedRoles={['admin']}>{L(AQChallengesPage)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },
  { path: '/admin/aq-courses',    element: <ProtectedRoute allowedRoles={['admin']}>{L(AQCoursesPage)}</ProtectedRoute>,     errorElement: <ErrorBoundary /> },
  { path: '/admin/aq-games',      element: <ProtectedRoute allowedRoles={['admin']}>{L(AQGamesPage)}</ProtectedRoute>,       errorElement: <ErrorBoundary /> },
  { path: '/admin/aq-games/:id',  element: <ProtectedRoute allowedRoles={['admin']}>{L(AQGameEditorPage)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },

  // ── Legacy Admin Routes (preserved) ─────────────────────────────────────────
  { path: '/admin/financials',         element: <ProtectedRoute allowedRoles={['admin']}>{L(FinancialsPage)}</ProtectedRoute>,         errorElement: <ErrorBoundary /> },
  { path: '/admin/students',           element: <ProtectedRoute allowedRoles={['admin']}>{L(StudentsPage)}</ProtectedRoute>,           errorElement: <ErrorBoundary /> },
  { path: '/admin/teachers',           element: <ProtectedRoute allowedRoles={['admin']}>{L(TeachersPage)}</ProtectedRoute>,           errorElement: <ErrorBoundary /> },
  { path: '/admin/classes',            element: <ProtectedRoute allowedRoles={['admin']}>{L(ClassesPage)}</ProtectedRoute>,            errorElement: <ErrorBoundary /> },
  { path: '/admin/subjects',           element: <ProtectedRoute allowedRoles={['admin']}>{L(SubjectsPage)}</ProtectedRoute>,           errorElement: <ErrorBoundary /> },
  { path: '/admin/groups',             element: <ProtectedRoute allowedRoles={['admin']}>{L(GroupsPage)}</ProtectedRoute>,             errorElement: <ErrorBoundary /> },
  { path: '/admin/schedules',          element: <ProtectedRoute allowedRoles={['admin']}>{L(SchedulesPage)}</ProtectedRoute>,          errorElement: <ErrorBoundary /> },
  { path: '/admin/attendance',         element: <ProtectedRoute allowedRoles={['admin']}>{L(AttendancePage)}</ProtectedRoute>,         errorElement: <ErrorBoundary /> },
  { path: '/admin/assignments',        element: <ProtectedRoute allowedRoles={['admin']}>{L(AssignmentsPage)}</ProtectedRoute>,        errorElement: <ErrorBoundary /> },
  { path: '/admin/quizzes',            element: <ProtectedRoute allowedRoles={['admin']}>{L(QuizzesPage)}</ProtectedRoute>,            errorElement: <ErrorBoundary /> },
  { path: '/admin/grades',             element: <ProtectedRoute allowedRoles={['admin']}>{L(GradesPage)}</ProtectedRoute>,             errorElement: <ErrorBoundary /> },
  { path: '/admin/announcements',      element: <ProtectedRoute allowedRoles={['admin']}>{L(AnnouncementsPage)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/admin/analytics',          element: <ProtectedRoute allowedRoles={['admin']}>{L(AnalyticsPage)}</ProtectedRoute>,          errorElement: <ErrorBoundary /> },
  { path: '/admin/notifications',      element: <ProtectedRoute allowedRoles={['admin']}>{L(NotificationsPage)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/admin/teacher-monitoring', element: <ProtectedRoute allowedRoles={['admin']}>{L(TeacherMonitoringPage)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },
  { path: '/admin/lecture-monitoring', element: <ProtectedRoute allowedRoles={['admin']}>{L(LectureMonitoringPage)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },
  { path: '/admin/teacher-salary',     element: <ProtectedRoute allowedRoles={['admin']}>{L(TeacherSalaryPage)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/admin/profile',            element: <ProtectedRoute allowedRoles={['admin']}>{L(StudentProfilePage)}</ProtectedRoute>,     errorElement: <ErrorBoundary /> },

  // ── Teacher Routes ───────────────────────────────────────────────────────────
  { path: '/teacher',               element: <ProtectedRoute allowedRoles={['teacher']}>{L(TeacherDashboard)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/teacher/schedule',      element: <ProtectedRoute allowedRoles={['teacher']}>{L(TeacherSchedulePage)}</ProtectedRoute>,   errorElement: <ErrorBoundary /> },
  { path: '/teacher/groups',        element: <ProtectedRoute allowedRoles={['teacher']}>{L(GroupsPage)}</ProtectedRoute>,            errorElement: <ErrorBoundary /> },
  { path: '/teacher/attendance',    element: <Navigate to="/teacher" replace /> },
  { path: '/teacher/assignments',   element: <ProtectedRoute allowedRoles={['teacher']}>{L(AssignmentsPage)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/teacher/notes',         element: <ProtectedRoute allowedRoles={['teacher']}>{L(TeacherNotesPage)}</ProtectedRoute>,     errorElement: <ErrorBoundary /> },
  { path: '/teacher/quizzes',       element: <ProtectedRoute allowedRoles={['teacher']}>{L(QuizzesPage)}</ProtectedRoute>,          errorElement: <ErrorBoundary /> },
  { path: '/teacher/grades',        element: <ProtectedRoute allowedRoles={['teacher']}>{L(GradesPage)}</ProtectedRoute>,           errorElement: <ErrorBoundary /> },
  { path: '/teacher/announcements', element: <ProtectedRoute allowedRoles={['teacher']}>{L(AnnouncementsPage)}</ProtectedRoute>,    errorElement: <ErrorBoundary /> },
  { path: '/teacher/profile',       element: <ProtectedRoute allowedRoles={['teacher']}>{L(StudentProfilePage)}</ProtectedRoute>,   errorElement: <ErrorBoundary /> },

  // ── Arabic Quest Student Routes ──────────────────────────────────────────────
  { path: '/student',                      element: <ProtectedRoute allowedRoles={['student']}>{L(ArabicQuestDashboard)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },
  { path: '/student/learn',                element: <ProtectedRoute allowedRoles={['student']}>{L(LearnPage)}</ProtectedRoute>,             errorElement: <ErrorBoundary /> },
  { path: '/student/learn/:courseId',      element: <ProtectedRoute allowedRoles={['student']}>{L(CoursePage)}</ProtectedRoute>,            errorElement: <ErrorBoundary /> },
  { path: '/student/lesson/:lessonId',     element: <ProtectedRoute allowedRoles={['student']}>{L(LessonPage)}</ProtectedRoute>,            errorElement: <ErrorBoundary /> },
  { path: '/student/challenges',           element: <ProtectedRoute allowedRoles={['student']}>{L(ChallengesPage)}</ProtectedRoute>,        errorElement: <ErrorBoundary /> },
  { path: '/student/progress',             element: <ProtectedRoute allowedRoles={['student']}>{L(ProgressPage)}</ProtectedRoute>,          errorElement: <ErrorBoundary /> },
  { path: '/student/profile',              element: <ProtectedRoute allowedRoles={['student']}>{L(AQProfilePage)}</ProtectedRoute>,         errorElement: <ErrorBoundary /> },
  // Games routes
  { path: '/student/games',                      element: <ProtectedRoute allowedRoles={['student']}>{L(GamesHubPage)}</ProtectedRoute>,        errorElement: <ErrorBoundary /> },
  { path: '/student/games/flashcard/:setId',     element: <ProtectedRoute allowedRoles={['student']}>{L(FlashcardGame)}</ProtectedRoute>,       errorElement: <ErrorBoundary /> },
  { path: '/student/games/quiz/:setId',          element: <ProtectedRoute allowedRoles={['student']}>{L(MultipleChoiceGame)}</ProtectedRoute>,  errorElement: <ErrorBoundary /> },
  { path: '/student/games/word-order/:setId',    element: <ProtectedRoute allowedRoles={['student']}>{L(WordOrderGame)}</ProtectedRoute>,       errorElement: <ErrorBoundary /> },
  { path: '/student/games/fill-blank/:setId',    element: <ProtectedRoute allowedRoles={['student']}>{L(FillBlankGame)}</ProtectedRoute>,       errorElement: <ErrorBoundary /> },
  { path: '/student/games/listening/:setId',     element: <ProtectedRoute allowedRoles={['student']}>{L(ListeningGame)}</ProtectedRoute>,       errorElement: <ErrorBoundary /> },
  { path: '/student/games/memory/:setId',        element: <ProtectedRoute allowedRoles={['student']}>{L(MemoryMatchGame)}</ProtectedRoute>,     errorElement: <ErrorBoundary /> },

  // ── Legacy Student Routes (preserved) ────────────────────────────────────────
  { path: '/student/schedule',          element: <ProtectedRoute allowedRoles={['student']}>{L(StudentSchedulePage)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/student/attendance',        element: <ProtectedRoute allowedRoles={['student']}>{L(StudentAttendancePage)}</ProtectedRoute>,    errorElement: <ErrorBoundary /> },
  { path: '/student/notes',             element: <ProtectedRoute allowedRoles={['student']}>{L(StudentNotesPage)}</ProtectedRoute>,         errorElement: <ErrorBoundary /> },
  { path: '/student/assignments',       element: <ProtectedRoute allowedRoles={['student']}>{L(StudentAssignmentsPage)}</ProtectedRoute>,   errorElement: <ErrorBoundary /> },
  { path: '/student/quizzes',           element: <ProtectedRoute allowedRoles={['student']}>{L(StudentQuizzesPage)}</ProtectedRoute>,       errorElement: <ErrorBoundary /> },
  { path: '/student/quiz/:quizId',      element: <ProtectedRoute allowedRoles={['student']}>{L(StudentQuizTakePage)}</ProtectedRoute>,      errorElement: <ErrorBoundary /> },
  { path: '/student/grades',            element: <ProtectedRoute allowedRoles={['student']}>{L(StudentGradesPage)}</ProtectedRoute>,        errorElement: <ErrorBoundary /> },
  { path: '/student/announcements',     element: <ProtectedRoute allowedRoles={['student']}>{L(StudentAnnouncementsPage)}</ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/notifications',     element: <ProtectedRoute allowedRoles={['student']}>{L(StudentNotificationsPage)}</ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/settings',          element: <ProtectedRoute allowedRoles={['student']}>{L(AQProfilePage)}</ProtectedRoute>,            errorElement: <ErrorBoundary /> },

  // ── Default ──────────────────────────────────────────────────────────────────
  { path: '*', element: <Navigate to="/login" replace /> },
]);
