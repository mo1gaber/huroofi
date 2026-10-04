import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Users, GraduationCap, BookOpen, Brain, ClipboardList, FileText,
  DollarSign, BarChart3, Bell, Megaphone, Settings, ChevronRight, X, Calendar, ShieldCheck, Calculator
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../utils';
import { useTranslation } from 'react-i18next';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path: string;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuthStore();
  const location = useLocation();
  const { t } = useTranslation();

  const adminNav: NavItem[] = [
    { icon: <BarChart3 className="h-5 w-5" />, label: t('nav.dashboard'), path: '/admin' },
    { icon: <GraduationCap className="h-5 w-5" />, label: t('nav.students'), path: '/admin/students' },
    { icon: <Users className="h-5 w-5" />, label: t('nav.teachers'), path: '/admin/teachers' },
    { icon: <BookOpen className="h-5 w-5" />, label: t('nav.groups'), path: '/admin/groups' },
    { icon: <FileText className="h-5 w-5" />, label: t('nav.subjects'), path: '/admin/subjects' },
    { icon: <Calendar className="h-5 w-5" />, label: t('nav.classes'), path: '/admin/classes' },
    { icon: <Calendar className="h-5 w-5" />, label: t('nav.schedule'), path: '/admin/schedules' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.assignments'), path: '/admin/assignments' },
    { icon: <Brain className="h-5 w-5" />, label: t('nav.quizzes'), path: '/admin/quizzes' },
    { icon: <BarChart3 className="h-5 w-5" />, label: 'Grades', path: '/admin/grades' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.attendance'), path: '/admin/attendance' },
    { icon: <ShieldCheck className="h-5 w-5" />, label: 'متابعة المدرسين (GPS)', path: '/admin/teacher-monitoring' },
    { icon: <BookOpen className="h-5 w-5 text-indigo-400" />, label: 'متابعة المحاضرات', path: '/admin/lecture-monitoring' },
    { icon: <Calculator className="h-5 w-5 text-amber-400" />, label: 'رواتب المدرسين', path: '/admin/teacher-salary' },
    { icon: <DollarSign className="h-5 w-5" />, label: t('nav.financials'), path: '/admin/financials' },
    { icon: <Megaphone className="h-5 w-5" />, label: t('nav.announcements'), path: '/admin/announcements' },
    { icon: <Bell className="h-5 w-5" />, label: t('nav.notifications'), path: '/admin/notifications' },
  ];

  const teacherNav: NavItem[] = [
    { icon: <BarChart3 className="h-5 w-5" />, label: t('nav.dashboard'), path: '/teacher' },
    { icon: <Calendar className="h-5 w-5" />, label: t('nav.schedule'), path: '/teacher/schedule' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.attendance'), path: '/teacher/attendance' },
    { icon: <FileText className="h-5 w-5" />, label: t('nav.notes'), path: '/teacher/notes' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.assignments'), path: '/admin/assignments' },
    { icon: <Brain className="h-5 w-5" />, label: t('nav.quizzes'), path: '/admin/quizzes' },
    { icon: <BarChart3 className="h-5 w-5" />, label: 'Grades', path: '/admin/grades' },
  ];

  const studentNav: NavItem[] = [
    { icon: <BarChart3 className="h-5 w-5" />, label: t('nav.dashboard'), path: '/student' },
    { icon: <Calendar className="h-5 w-5" />, label: t('nav.schedule'), path: '/student/schedule' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.assignments'), path: '/student/assignments' },
    { icon: <FileText className="h-5 w-5" />, label: t('nav.notes'), path: '/student/notes' },
    { icon: <Brain className="h-5 w-5" />, label: t('nav.quizzes'), path: '/student/quizzes' },
    { icon: <BarChart3 className="h-5 w-5" />, label: 'Grades', path: '/student/grades' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.attendance'), path: '/student/attendance' },
    { icon: <Megaphone className="h-5 w-5" />, label: t('nav.announcements'), path: '/student/announcements' },
    { icon: <Bell className="h-5 w-5" />, label: t('nav.notifications'), path: '/student/notifications' },
  ];

  const getNavItems = () => {
    switch (user?.role) {
      case 'admin': return adminNav;
      case 'teacher': return teacherNav;
      case 'student': return studentNav;
      default: return [];
    }
  };

  const nav = getNavItems();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 left-0 z-50 h-full w-72 flex flex-col',
        'transition-transform duration-300 ease-in-out',
        'lg:translate-x-0 lg:static lg:z-auto',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )} style={{ background: '#0f0505', borderRight: '1px solid rgba(192,57,43,0.18)' }}>

        {/* Logo Header */}
        <div className="flex items-center justify-between h-16 px-6" style={{ borderBottom: '1px solid rgba(192,57,43,0.18)' }}>
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full shadow-md overflow-hidden shrink-0 border border-gray-700">
              <img src="/logo.png" alt="Logo" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-gray-100 text-base tracking-tight leading-none">百言教育</span>
              <span className="text-[10px] font-semibold mt-0.5 leading-none text-gray-400">Baiyan Education</span>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white transition-colors"
            style={{ background: 'transparent' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User info */}
        {user && (
          <div className="px-4 py-4" style={{ borderBottom: '1px solid rgba(192,57,43,0.18)' }}>
            <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(192,57,43,0.08)' }}>
              <Avatar name={user.full_name} src={user.avatar_url} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-100 truncate">{user.full_name}</p>
                <p className="text-xs capitalize" style={{ color: '#D4A017' }}>{user.role}</p>
              </div>
              <Link to={`/${user.role}/profile`} className="text-gray-500 transition-colors hover:text-[#D4A017]">
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {nav.map((item) => {
            const isActive = location.pathname === item.path ||
              (item.path !== `/${user?.role}` && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium',
                  'transition-all duration-150 group'
                )}
                style={isActive ? {
                  background: 'linear-gradient(135deg, rgba(160,0,0,0.9), rgba(192,57,43,0.8))',
                  color: '#fff',
                  boxShadow: '0 2px 12px rgba(160,0,0,0.35)',
                } : {
                  color: '#9ca3af',
                }}
              >
                <span style={{ color: isActive ? '#fff' : '#6b7280' }} className="group-hover:text-[#D4A017] transition-colors">
                  {item.icon}
                </span>
                <span className="flex-1 group-hover:text-gray-100 transition-colors">{item.label}</span>
                {isActive && <ChevronRight className="h-4 w-4 opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3" style={{ borderTop: '1px solid rgba(192,57,43,0.18)' }}>
          <p className="text-xs text-center font-medium" style={{ color: '#4b5563' }}>مركز بيان © 2026</p>
        </div>
      </aside>
    </>
  );
}
