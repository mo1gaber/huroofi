import type {
  Profile, Class, Subject, Group, Schedule, AttendanceRecord,
  Assignment, Quiz, Grade, Announcement, Notification,
  Payment, PayrollRecord
} from '../types';

export function isDemoMode(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  return !url || url.includes('placeholder') || url.includes('your-project-ref');
}

// Clean Slate: No hardcoded initial state. All data persists directly to Supabase PostgreSQL.
export const initialStudents: Profile[] = [];
export const initialTeachers: Profile[] = [];
export const initialClasses: Class[] = [];
export const initialSubjects: Subject[] = [];
export const initialGroups: Group[] = [];
export const initialSchedules: Schedule[] = [];
export const initialAssignments: Assignment[] = [];
export const initialQuizzes: Quiz[] = [];
export const initialGrades: Grade[] = [];
export const initialAnnouncements: Announcement[] = [];
export const initialPayments: Payment[] = [];
export const initialPayroll: PayrollRecord[] = [];
