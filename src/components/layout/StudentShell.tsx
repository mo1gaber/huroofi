import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, BookOpen, Trophy, TrendingUp, User, Menu, X, LogOut, ChevronRight, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../providers/AuthProvider';
import { BayanLogoImg } from '../brand/BayanLogoImg';

interface StudentShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { path: '/student', icon: Home, labelKey: 'nav.home', label: '首页', exact: true },
  { path: '/student/learn', icon: BookOpen, labelKey: 'nav.learn', label: '学习', exact: false },
  { path: '/student/challenges', icon: Trophy, labelKey: 'nav.challenges', label: '挑战', exact: false },
  { path: '/student/progress', icon: TrendingUp, labelKey: 'nav.progress', label: '进度', exact: false },
  { path: '/student/profile', icon: User, labelKey: 'nav.profile', label: '我', exact: false },
] as const;

export function StudentShell({ children }: StudentShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (item: (typeof NAV_ITEMS)[number]) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div
      className="flex flex-col h-[100dvh] overflow-hidden"
      style={{ backgroundColor: '#111315' }}
    >
      {/* ── Top bar ── */}
      <header
        className="flex items-center justify-between px-4 pt-safe"
        style={{
          backgroundColor: 'rgba(17,19,21,0.95)',
          borderBottom: '1px solid rgba(216,182,108,0.1)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          height: '56px',
          flexShrink: 0,
        }}
      >
        {/* Logo */}
        <Link to="/student" className="flex items-center gap-2">
          <BayanLogoImg variant="emblem" size={36} />
          <span
            style={{
              color: '#FFFFFF',
              fontFamily: '"Noto Serif SC", serif',
              fontSize: '1rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            百言教育
          </span>
        </Link>

        {/* Right: drawer button */}
        <button
          onClick={() => setDrawerOpen(true)}
          className="p-2 rounded-lg transition-colors"
          style={{ color: '#D8B66C' }}
          aria-label="打开菜单"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* ── Drawer ── */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40"
              style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
            />
            {/* Panel */}
            <motion.div
              key="drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed top-0 right-0 h-full w-72 z-50 flex flex-col pt-safe"
              style={{
                backgroundColor: '#1a1c1e',
                borderLeft: '1px solid rgba(216,182,108,0.15)',
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ borderBottom: '1px solid rgba(216,182,108,0.1)' }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: 'rgba(216,182,108,0.2)', color: '#D8B66C' }}
                  >
                    {user?.full_name?.[0] ?? '?'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{user?.full_name ?? '—'}</p>
                    <p className="text-xs" style={{ color: '#777' }}>{user?.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-1 rounded-lg"
                  style={{ color: '#777' }}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Nav links */}
              <nav className="flex-1 py-4 px-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl transition-colors"
                      style={{
                        backgroundColor: active ? 'rgba(216,182,108,0.12)' : 'transparent',
                        color: active ? '#D8B66C' : '#B8B8B8',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="h-5 w-5" />
                        <span
                          className="text-sm font-medium"
                          style={{ fontFamily: '"Noto Serif SC", sans-serif' }}
                        >
                          {t(item.labelKey, item.label)}
                        </span>
                      </div>
                      <ChevronRight className="h-4 w-4 opacity-40" />
                    </Link>
                  );
                })}

                <div
                  className="my-3"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
                />

                <Link
                  to="/student/settings"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl transition-colors"
                  style={{ color: '#B8B8B8' }}
                >
                  <Settings className="h-5 w-5" />
                  <span className="text-sm font-medium">
                    {t('nav.settings', '设置')}
                  </span>
                </Link>
              </nav>

              {/* Sign out */}
              <div className="p-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-3 w-full px-3 py-3 rounded-xl transition-colors hover:bg-red-900/20"
                  style={{ color: '#EF4444' }}
                >
                  <LogOut className="h-5 w-5" />
                  <span className="text-sm font-medium">{t('nav.logout', '退出登录')}</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Main scrollable content ── */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>

      {/* ── Bottom Navigation ── */}
      <nav
        className="mobile-nav flex-shrink-0 pb-safe"
        style={{ height: 'calc(60px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="flex h-[60px]">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative"
                style={{ color: active ? '#D8B66C' : '#555' }}
                aria-label={item.label}
              >
                {/* Active indicator */}
                {active && (
                  <motion.div
                    layoutId="nav-pill"
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full"
                    style={{ backgroundColor: '#D8B66C' }}
                  />
                )}
                <item.icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.5 : 1.8}
                />
                <span
                  className="text-[10px] font-medium"
                  style={{ fontFamily: '"Noto Serif SC", sans-serif' }}
                >
                  {t(item.labelKey, item.label)}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
