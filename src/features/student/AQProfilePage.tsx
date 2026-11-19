import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { User, Globe, LogOut, ChevronRight, Zap, Star, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../providers/AuthProvider';
import { supabase } from '../../lib/supabase';

const LANGUAGES = [
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  { code: 'zh', label: '中文', flag: '🇨🇳' },
] as const;

export default function AQProfilePage() {
  const { user } = useAuthStore();
  const { signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [showLangPicker, setShowLangPicker] = useState(false);

  const isAr = i18n.language === 'ar';

  const { data: profile } = useQuery({
    queryKey: ['aq-profile-full', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: stats } = useQuery({
    queryKey: ['aq-profile-stats', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const [lessonsRes, achievementsRes] = await Promise.all([
        supabase
          .from('lesson_progress')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', user.id)
          .eq('is_completed', true),
        supabase
          .from('student_achievements')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', user.id),
      ]);
      return {
        lessons: lessonsRes.count ?? 0,
        achievements: achievementsRes.count ?? 0,
      };
    },
    enabled: !!user?.id,
  });

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  async function handleLanguageChange(code: string) {
    localStorage.setItem('aq-language', code);
    await i18n.changeLanguage(code);
    if (user?.id) {
      await supabase
        .from('profiles')
        .update({ preferred_language: code })
        .eq('id', user.id);
    }
    setShowLangPicker(false);
  }

  const isBayan = profile?.student_category === 'bayan_center';
  const isPremium = profile?.subscription_status === 'active';
  const xp = profile?.xp_total ?? 0;
  const streak = profile?.current_streak ?? 0;
  const displayName = user?.full_name ?? profile?.full_name ?? '—';
  const currentLang = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0];

  return (
    <StudentShell>
      <div className="px-4 py-5 space-y-5 pb-4" style={{ maxWidth: 480, margin: '0 auto' }}>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1
            className="text-xl font-bold"
            style={{
              color: '#F0FDF4',
              fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
            }}
          >
            {isAr ? 'الملف الشخصي' : '个人中心'}
          </h1>
        </motion.div>

        {/* User Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: '#111E14',
            border: '1px solid rgba(16,185,129,0.15)',
            borderRadius: 16,
            padding: 20,
          }}
        >
          <div className="flex items-center gap-4">
            <div
              className="flex items-center justify-center rounded-2xl"
              style={{
                width: 56,
                height: 56,
                background: 'linear-gradient(135deg, #10B981, #059669)',
                color: '#fff',
                fontSize: 22,
                fontWeight: 700,
                boxShadow: '0 4px 14px rgba(16,185,129,0.4)',
              }}
            >
              {displayName[0] ?? <User className="h-6 w-6" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-base truncate">{displayName}</span>
              </div>
              <p className="text-xs text-gray-400 truncate mt-0.5">{user?.email}</p>
              {isBayan && (
                <span
                  className="inline-block text-xs font-semibold px-2 py-0.5 rounded-full mt-1.5"
                  style={{
                    background: 'rgba(16,185,129,0.15)',
                    color: '#34D399',
                    border: '1px solid rgba(16,185,129,0.3)',
                  }}
                >
                  {isAr ? 'طالب مركز بيان' : '百言教育学员'}
                </span>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div
            className="grid grid-cols-2 gap-3 mt-4 pt-4"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-emerald-400 mb-0.5">
                <Zap className="h-4 w-4" />
                <span className="text-xs text-gray-400">{isAr ? 'النقاط' : '总经验值'}</span>
              </div>
              <span className="text-lg font-bold text-white">{xp.toLocaleString()} XP</span>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-orange-400 mb-0.5">
                <Star className="h-4 w-4" />
                <span className="text-xs text-gray-400">{isAr ? 'الأيام المتتالية' : '连续学习'}</span>
              </div>
              <span className="text-lg font-bold text-white">
                {streak} {isAr ? 'يوم' : '天'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Settings List */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            background: '#111E14',
            border: '1px solid rgba(16,185,129,0.12)',
            borderRadius: 16,
            overflow: 'hidden',
          }}
        >
          {/* Language Selector */}
          <button
            onClick={() => setShowLangPicker(!showLangPicker)}
            className="flex items-center justify-between w-full px-4 py-4 transition-colors hover:bg-white/5"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
          >
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5" style={{ color: '#10B981' }} />
              <span
                className="text-sm"
                style={{
                  color: '#F0FDF4',
                  fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
                }}
              >
                {isAr ? 'لغة التطبيق' : '语言设置'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: '#10B981' }}>
                {currentLang.flag} {currentLang.label}
              </span>
              <ChevronRight className="h-4 w-4" style={{ color: '#6B7280' }} />
            </div>
          </button>

          {/* Language picker */}
          {showLangPicker && (
            <div style={{ background: 'rgba(16,185,129,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className="flex items-center justify-between w-full px-6 py-3 transition-colors hover:bg-white/5"
                >
                  <span className="text-sm" style={{ color: '#F0FDF4' }}>
                    {lang.flag} {lang.label}
                  </span>
                  {i18n.language === lang.code && (
                    <span style={{ color: '#10B981', fontWeight: 700 }}>✓</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Subscription status */}
          <div
            className="flex items-center justify-between px-4 py-4"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
          >
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5" style={{ color: '#10B981' }} />
              <span
                className="text-sm"
                style={{
                  color: '#9CA3AF',
                  fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
                }}
              >
                {isAr ? 'نوع الحساب' : '订阅状态'}
              </span>
            </div>
            <span
              className="text-xs font-semibold px-2.5 py-1 rounded-lg"
              style={{
                background: 'rgba(16,185,129,0.15)',
                color: '#34D399',
              }}
            >
              {isBayan
                ? (isAr ? 'طالب مركز بيان (مجاني)' : '百言学员免费')
                : isPremium
                ? (isAr ? 'اشتراك نشط' : '高级会员')
                : (isAr ? 'الخطة القياسية' : '标准学习计划')}
            </span>
          </div>

          {/* Lessons completed */}
          <div className="flex items-center justify-between px-4 py-4">
            <div className="flex items-center gap-3">
              <Star className="h-5 w-5" style={{ color: '#10B981' }} />
              <span
                className="text-sm"
                style={{
                  color: '#9CA3AF',
                  fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
                }}
              >
                {isAr ? 'الدروس المكتملة' : '已完成课程'}
              </span>
            </div>
            <span className="text-sm font-bold text-white">{stats?.lessons ?? 0}</span>
          </div>
        </motion.div>

        {/* Sign out */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          onClick={handleSignOut}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl transition-colors"
          style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            color: '#EF4444',
          }}
        >
          <LogOut className="h-4 w-4" />
          <span
            className="text-sm font-medium"
            style={{ fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif' }}
          >
            {isAr ? 'تسجيل الخروج' : '退出登录'}
          </span>
        </motion.button>
      </div>
    </StudentShell>
  );
}
