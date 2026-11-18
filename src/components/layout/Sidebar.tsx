import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Users, GraduationCap, BookOpen, Brain, ClipboardList, FileText,
  DollarSign, BarChart3, Bell, Megaphone, ChevronRight, X, Calendar,
  ShieldCheck, Calculator, Trophy, Home, User,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { Avatar } from '../ui/Avatar';
import { cn } from '../../utils';
import { useTranslation } from 'react-i18next';
import { BayanLogoImg } from '../brand/BayanLogoImg';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path: string;
  group?: string;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuthStore();
  const location = useLocation();
  const { t } = useTranslation();

  const adminNav: NavItem[] = [
    // Arabic Quest
    { icon: <Home className="h-5 w-5" />,         label: '概览',                      path: '/admin',                   group: 'Arabic Quest' },
    { icon: <Users className="h-5 w-5" />,         label: '学员管理',                   path: '/admin/aq-students',        group: 'Arabic Quest' },
    { icon: <BookOpen className="h-5 w-5" />,      label: '课程管理',                   path: '/admin/aq-courses',         group: 'Arabic Quest' },
    { icon: <Trophy className="h-5 w-5" />,        label: '挑战管理',                   path: '/admin/aq-challenges',      group: 'Arabic Quest' },
    { icon: <BarChart3 className="h-5 w-5" />,     label: '数据报告',                   path: '/admin/analytics',          group: 'Arabic Quest' },
    // Center Management
    { icon: <GraduationCap className="h-5 w-5" />, label: t('nav.students'),            path: '/admin/students',           group: '中心管理' },
    { icon: <Users className="h-5 w-5" />,         label: t('nav.teachers'),            path: '/admin/teachers',           group: '中心管理' },
    { icon: <BookOpen className="h-5 w-5" />,      label: t('nav.groups'),              path: '/admin/groups',             group: '中心管理' },
    { icon: <Calendar className="h-5 w-5" />,      label: t('nav.schedule'),            path: '/admin/schedules',          group: '中心管理' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.attendance'),          path: '/admin/attendance',         group: '中心管理' },
    { icon: <DollarSign className="h-5 w-5" />,    label: t('nav.financials'),          path: '/admin/financials',         group: '中心管理' },
    { icon: <ShieldCheck className="h-5 w-5" />,   label: '教师监控 (GPS)',              path: '/admin/teacher-monitoring', group: '中心管理' },
    { icon: <BookOpen className="h-5 w-5" />,      label: '讲课监控',                   path: '/admin/lecture-monitoring', group: '中心管理' },
    { icon: <Calculator className="h-5 w-5" />,    label: '教师薪资',                   path: '/admin/teacher-salary',     group: '中心管理' },
    { icon: <Megaphone className="h-5 w-5" />,     label: t('nav.announcements'),       path: '/admin/announcements',      group: '中心管理' },
  ];

  const teacherNav: NavItem[] = [
    { icon: <BarChart3 className="h-5 w-5" />,     label: t('nav.dashboard'), path: '/teacher' },
    { icon: <Calendar className="h-5 w-5" />,      label: t('nav.schedule'),  path: '/teacher/schedule' },
    { icon: <FileText className="h-5 w-5" />,      label: t('nav.notes'),     path: '/teacher/notes' },
    { icon: <ClipboardList className="h-5 w-5" />, label: t('nav.assignments'), path: '/admin/assignments' },
    { icon: <Brain className="h-5 w-5" />,         label: t('nav.quizzes'),   path: '/admin/quizzes' },
  ];

  const getNavItems = () => {
    switch (user?.role) {
      case 'admin':   return adminNav;
      case 'teacher': return teacherNav;
      default:        return [];
    }
  };

  const nav = getNavItems();

  // Group nav items
  const groups: Record<string, NavItem[]> = {};
  nav.forEach((item) => {
    const key = item.group ?? '';
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  });

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full z-50 flex flex-col transition-transform duration-300 ease-in-out',
          'lg:relative lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        style={{
          width: '240px',
          backgroundColor: '#1a1c1e',
          borderRight: '1px solid rgba(216,182,108,0.1)',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-2.5 px-4 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid rgba(216,182,108,0.1)' }}
        >
          <BayanLogoImg variant="emblem" size={36} />
          <div>
            <p
              style={{
                color: '#FFFFFF',
                fontFamily: '"Noto Serif SC", serif',
                fontSize: '0.9rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                lineHeight: 1.2,
              }}
            >
              百言教育
            </p>
            <p style={{ color: '#D8B66C', fontSize: '0.65rem', letterSpacing: '0.05em' }}>
              ADMIN
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-auto lg:hidden p-1 rounded-lg"
            style={{ color: '#555' }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {Object.entries(groups).map(([groupName, items]) => (
            <div key={groupName} className="mb-3">
              {groupName && (
                <p
                  className="px-3 py-1 text-xs font-semibold uppercase tracking-wider mb-1"
                  style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif', fontSize: '0.65rem' }}
                >
                  {groupName}
                </p>
              )}
              {items.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl transition-all mb-0.5"
                    style={{
                      backgroundColor: isActive ? 'rgba(216,182,108,0.12)' : 'transparent',
                      color: isActive ? '#D8B66C' : '#888',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span style={{ color: isActive ? '#D8B66C' : '#555' }}>{item.icon}</span>
                      <span className="text-sm font-medium" style={{ fontFamily: '"Noto Serif SC", serif' }}>
                        {item.label}
                      </span>
                    </div>
                    {isActive && <ChevronRight className="h-3.5 w-3.5" style={{ color: '#D8B66C' }} />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User info at bottom */}
        <div
          className="p-3 flex-shrink-0"
          style={{ borderTop: '1px solid rgba(216,182,108,0.1)' }}
        >
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.03)' }}>
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
              style={{ background: 'rgba(216,182,108,0.2)', color: '#D8B66C' }}
            >
              {user?.full_name?.[0] ?? 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user?.full_name}</p>
              <p className="text-xs truncate" style={{ color: '#555' }}>
                {user?.role === 'admin' ? '管理员' : '教师'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
