import { Menu, Sun, Moon, LogOut, Globe } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../providers/AuthProvider';
import { Avatar } from '../ui/Avatar';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
}

export function TopBar({ onMenuClick, title }: TopBarProps) {
  const { theme, toggleTheme } = useThemeStore();
  const { user } = useAuthStore();
  const { signOut } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const { i18n, t } = useTranslation();

  const notifPath = user ? `/${user.role}/notifications` : '/';

  // Update document direction based on language
  useEffect(() => {
    document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
  }, [i18n.language]);

  // Default to Chinese for students on first login
  useEffect(() => {
    if (user?.role === 'student') {
      const isStudentLangSet = localStorage.getItem('student_lang_initialized');
      if (!isStudentLangSet) {
        i18n.changeLanguage('zh');
        localStorage.setItem('student_lang_initialized', 'true');
      }
    }
  }, [user, i18n]);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    setShowLangMenu(false);
  };

  return (
    <header
      className="h-16 backdrop-blur-md flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30"
      style={{ background: 'rgba(17,19,21,0.95)', borderBottom: '1px solid rgba(216,182,108,0.1)', backdropFilter: 'blur(12px)' }}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-gray-400 hover:text-white transition-colors"
          style={{ background: 'transparent' }}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {title && <h1 className="text-sm font-semibold text-gray-100 hidden sm:block">{title}</h1>}
      </div>

      <div className="flex items-center gap-2">
        {/* Language Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowLangMenu(!showLangMenu)}
            className="p-2 rounded-xl text-gray-400 hover:text-white transition-colors flex items-center gap-2"
            aria-label="Change language"
          >
            <Globe className="h-5 w-5" />
            <span className="text-xs font-medium uppercase">{i18n.language.substring(0,2)}</span>
          </button>
          
          {showLangMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowLangMenu(false)} />
              <div className="absolute top-full rtl:left-0 ltr:right-0 mt-2 w-32 rounded-xl shadow-xl z-50 overflow-hidden" style={{ background: '#1a1c1e', border: '1px solid rgba(216,182,108,0.2)' }}>
                <button onClick={() => changeLanguage('ar')} className="w-full text-start px-4 py-2 text-sm" style={{ color: '#B8B8B8' }}>العربية</button>
                <button onClick={() => changeLanguage('zh')} className="w-full text-start px-4 py-2 text-sm" style={{ color: '#B8B8B8' }}>中文</button>
                {user?.role !== 'student' && (
                  <button onClick={() => changeLanguage('en')} className="w-full text-start px-4 py-2 text-sm" style={{ color: '#B8B8B8' }}>English</button>
                )}
              </div>
            </>
          )}
        </div>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-gray-400 hover:text-white transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        {user && (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1.5 rounded-xl transition-colors"
              style={{ background: 'transparent' }}
            >
              <Avatar name={user.full_name} src={user.avatar_url} size="sm" />
              <span className="text-sm text-gray-300 hidden md:block">{user.full_name.split(' ')[0]}</span>
            </button>

            {showUserMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
                <div
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl shadow-2xl z-20 overflow-hidden"
                  style={{ background: '#130707', border: '1px solid rgba(192,57,43,0.25)' }}
                >
                  <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(192,57,43,0.18)' }}>
                    <p className="text-sm font-medium text-gray-100">{user.full_name}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                  <div className="p-1">
                    <Link
                      to={`/${user.role}/profile`}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white transition-colors"
                      style={{ background: 'transparent' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(192,57,43,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      {t('nav.profile')}
                    </Link>
                    <button
                      onClick={() => { setShowUserMenu(false); signOut(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      {t('nav.logout')}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
