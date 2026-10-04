import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';

// Auth Pages
import LoginPage from '../features/auth/LoginPage';
import ForgotPasswordPage from '../features/auth/ForgotPasswordPage';
import ResetPasswordPage from '../features/auth/ResetPasswordPage';

// Admin Pages
import AdminDashboard from '../features/admin/AdminDashboard';
import FinancialsPage from '../features/admin/FinancialsPage';
import StudentsPage from '../features/admin/StudentsPage';
import TeachersPage from '../features/admin/TeachersPage';
import ClassesPage from '../features/admin/ClassesPage';
import SubjectsPage from '../features/admin/SubjectsPage';
import GroupsPage from '../features/admin/GroupsPage';
import SchedulesPage from '../features/admin/SchedulesPage';
import AttendancePage from '../features/admin/AttendancePage';
import AssignmentsPage from '../features/admin/AssignmentsPage';
import QuizzesPage from '../features/admin/QuizzesPage';
import GradesPage from '../features/admin/GradesPage';
import AnnouncementsPage from '../features/admin/AnnouncementsPage';
import AnalyticsPage from '../features/admin/AnalyticsPage';
import NotificationsPage from '../features/admin/NotificationsPage';
import TeacherMonitoringPage from '../features/admin/TeacherMonitoringPage';
import LectureMonitoringPage from '../features/admin/LectureMonitoringPage';
import TeacherSalaryPage from '../features/admin/TeacherSalaryPage';

// Teacher Pages
import TeacherDashboard from '../features/teacher/TeacherDashboard';
import TeacherAttendancePage from '../features/teacher/TeacherAttendancePage';
import TeacherNotesPage from '../features/teacher/TeacherNotesPage';
import TeacherSchedulePage from '../features/teacher/TeacherSchedulePage';

// Student Pages
import StudentDashboard from '../features/student/StudentDashboard';
import StudentSchedulePage from '../features/student/StudentSchedulePage';
import StudentAttendancePage from '../features/student/StudentAttendancePage';
import StudentAssignmentsPage from '../features/student/StudentAssignmentsPage';
import StudentQuizzesPage from '../features/student/StudentQuizzesPage';
import StudentQuizTakePage from '../features/student/StudentQuizTakePage';
import StudentGradesPage from '../features/student/StudentGradesPage';
import StudentAnnouncementsPage from '../features/student/StudentAnnouncementsPage';
import StudentNotificationsPage from '../features/student/StudentNotificationsPage';
import StudentProfilePage from '../features/student/StudentProfilePage';
import StudentNotesPage from '../features/student/StudentNotesPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <ErrorBoundary /> },
  { path: '/forgot-password', element: <ForgotPasswordPage />, errorElement: <ErrorBoundary /> },
  { path: '/reset-password', element: <ResetPasswordPage />, errorElement: <ErrorBoundary /> },

  // Admin Routes
  { path: '/admin', element: <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/financials', element: <ProtectedRoute allowedRoles={['admin']}><FinancialsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/students', element: <ProtectedRoute allowedRoles={['admin']}><StudentsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/teachers', element: <ProtectedRoute allowedRoles={['admin']}><TeachersPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/classes', element: <ProtectedRoute allowedRoles={['admin']}><ClassesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/subjects', element: <ProtectedRoute allowedRoles={['admin']}><SubjectsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/groups', element: <ProtectedRoute allowedRoles={['admin']}><GroupsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/schedules', element: <ProtectedRoute allowedRoles={['admin']}><SchedulesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/attendance', element: <ProtectedRoute allowedRoles={['admin']}><AttendancePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/assignments', element: <ProtectedRoute allowedRoles={['admin']}><AssignmentsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/quizzes', element: <ProtectedRoute allowedRoles={['admin']}><QuizzesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/grades', element: <ProtectedRoute allowedRoles={['admin']}><GradesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/announcements', element: <ProtectedRoute allowedRoles={['admin']}><AnnouncementsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/analytics', element: <ProtectedRoute allowedRoles={['admin']}><AnalyticsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/notifications', element: <ProtectedRoute allowedRoles={['admin']}><NotificationsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/teacher-monitoring', element: <ProtectedRoute allowedRoles={['admin']}><TeacherMonitoringPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/lecture-monitoring', element: <ProtectedRoute allowedRoles={['admin']}><LectureMonitoringPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/teacher-salary', element: <ProtectedRoute allowedRoles={['admin']}><TeacherSalaryPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/admin/profile', element: <ProtectedRoute allowedRoles={['admin']}><StudentProfilePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },

  // Teacher Routes
  { path: '/teacher', element: <ProtectedRoute allowedRoles={['teacher']}><TeacherDashboard /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/schedule', element: <ProtectedRoute allowedRoles={['teacher']}><TeacherSchedulePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/groups', element: <ProtectedRoute allowedRoles={['teacher']}><GroupsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/attendance', element: <ProtectedRoute allowedRoles={['teacher']}><TeacherAttendancePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/assignments', element: <ProtectedRoute allowedRoles={['teacher']}><AssignmentsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/notes', element: <ProtectedRoute allowedRoles={['teacher']}><TeacherNotesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/quizzes', element: <ProtectedRoute allowedRoles={['teacher']}><QuizzesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/grades', element: <ProtectedRoute allowedRoles={['teacher']}><GradesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/announcements', element: <ProtectedRoute allowedRoles={['teacher']}><AnnouncementsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/teacher/profile', element: <ProtectedRoute allowedRoles={['teacher']}><StudentProfilePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },

  // Student Routes
  { path: '/student', element: <ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/schedule', element: <ProtectedRoute allowedRoles={['student']}><StudentSchedulePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/attendance', element: <ProtectedRoute allowedRoles={['student']}><StudentAttendancePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/notes', element: <ProtectedRoute allowedRoles={['student']}><StudentNotesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/assignments', element: <ProtectedRoute allowedRoles={['student']}><StudentAssignmentsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/quizzes', element: <ProtectedRoute allowedRoles={['student']}><StudentQuizzesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/quiz/:quizId', element: <ProtectedRoute allowedRoles={['student']}><StudentQuizTakePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/grades', element: <ProtectedRoute allowedRoles={['student']}><StudentGradesPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/announcements', element: <ProtectedRoute allowedRoles={['student']}><StudentAnnouncementsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/notifications', element: <ProtectedRoute allowedRoles={['student']}><StudentNotificationsPage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },
  { path: '/student/profile', element: <ProtectedRoute allowedRoles={['student']}><StudentProfilePage /></ProtectedRoute>, errorElement: <ErrorBoundary /> },

  // Default redirect
  { path: '*', element: <Navigate to="/login" replace /> },
]);
