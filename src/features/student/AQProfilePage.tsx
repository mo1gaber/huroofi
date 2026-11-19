import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { User, Globe, LogOut, ChevronRight, Crown, Zap, Star, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../providers/AuthProvider';
import { supabase } from '../../lib/supabase';

const LANGUAGES = [
  { code: 'zh', label: '中文', flag: '🇨🇳' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
] as const;

export default function AQProfilePage() {
  const { user } = useAuthStore();
  const { signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [showLangPicker, setShowLangPicker] = useState(false);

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
    // Store in our dedicated localStorage key so i18n picks it up on reload
    localStorage.setItem('aq-language', code);
    await i18n.changeLanguage(code);
    // Save to Supabase profile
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
      <div className="px-4 py-5 space-y-5 pb-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1
            className="text-xl font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {t('profile.title', '个人资料')}
          </h1>
        </motion.div>

        {/* Avatar + name */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="card-dark p-5 flex items-center gap-4"
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold flex-shrink-0"
            style={{ background: 'rgba(216,182,108,0.2)', color: '#D8B66C' }}
          >
            {displayName[0] ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-base text-white truncate">{displayName}</p>
            <p className="text-xs truncate mt-0.5" style={{ color: '#777' }}>{user?.email}</p>

            {/* Badge row */}
            <div className="flex flex-wrap gap-2 mt-2">
              {isBayan && (
                <span
                  className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg font-medium"
                  style={{ background: 'rgba(216,182,108,0.15)', color: '#D8B66C', border: '1px solid rgba(216,182,108,0.3)' }}
                >
                  <Crown className="h-3 w-3" /> {t('profile.bayan_student', '百言学员')}
                </span>
              )}
              {isPremium && !isBayan && (
                <span
                  className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg font-medium"
                  style={{ background: 'rgba(168,139,250,0.15)', color: '#a78bfa', border: '1px solid rgba(168,139,250,0.3)' }}
                >
                  <Star className="h-3 w-3" /> {t('profile.premium', '高级订阅')}
                </span>
              )}
              {!isPremium && !isBayan && (
                <span
                  className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg font-medium"
                  style={{ background: 'rgba(119,119,119,0.12)', color: '#777', border: '1px solid rgba(119,119,119,0.2)' }}
                >
                  {t('profile.free_plan', '免费计划')}
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: t('dashboard.total_xp', 'XP'), value: xp.toLocaleString(), icon: Zap, color: '#D8B66C' },
            { label: t('dashboard.current_streak', '连续'), value: `${streak}天`, icon: User, color: '#FF6B2B' },
            { label: t('dashboard.achievements', '成就'), value: stats?.achievements ?? 0, icon: Star, color: '#a78bfa' },
          ].map(({ label, value, icon: Icon, color }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
              className="card-dark p-3 text-center"
            >
              <Icon className="h-4 w-4 mx-auto mb-1" style={{ color }} />
              <p className="text-base font-bold text-white">{value}</p>
              <p className="text-xs" style={{ color: '#777', fontFamily: '"Noto Serif SC", serif' }}>{label}</p>
            </motion.div>
          ))}
        </div>

        {/* Settings list */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-dark overflow-hidden"
        >
          {/* Language */}
          <button
            onClick={() => setShowLangPicker(!showLangPicker)}
            className="flex items-center justify-between w-full px-4 py-4 transition-colors hover:bg-white/5"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
          >
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5" style={{ color: '#D8B66C' }} />
              <span className="text-sm" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
                {t('profile.language', '语言设置')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm" style={{ color: '#777' }}>
                {currentLang.flag} {currentLang.label}
              </span>
              <ChevronRight className="h-4 w-4" style={{ color: '#444' }} />
            </div>
          </button>

          {/* Language picker */}
          {showLangPicker && (
            <div style={{ background: 'rgba(216,182,108,0.04)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className="flex items-center justify-between w-full px-6 py-3 transition-colors hover:bg-white/5"
                >
                  <span className="text-sm" style={{ color: '#B8B8B8' }}>
                    {lang.flag} {lang.label}
                  </span>
                  {i18n.language === lang.code && (
                    <span style={{ color: '#D8B66C' }}>✓</span>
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
              <Shield className="h-5 w-5" style={{ color: '#D8B66C' }} />
              <span className="text-sm" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
                {t('profile.subscription', '订阅状态')}
              </span>
            </div>
            <span
              className="text-xs font-medium px-2 py-1 rounded-lg"
              style={{
                background: isBayan || isPremium ? 'rgba(216,182,108,0.15)' : 'rgba(119,119,119,0.12)',
                color: isBayan || isPremium ? '#D8B66C' : '#777',
              }}
            >
              {isBayan
                ? t('profile.bayan_free', '百言学员免费')
                : isPremium
                ? t('profile.active_premium', '高级有效')
                : t('profile.free_plan', '免费计划')}
            </span>
          </div>

          {/* Lessons completed */}
          <div className="flex items-center justify-between px-4 py-4">
            <div className="flex items-center gap-3">
              <Star className="h-5 w-5" style={{ color: '#D8B66C' }} />
              <span className="text-sm" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
                {t('progress.completed_lessons', '已完成课程')}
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
          <span className="text-sm font-medium" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            {t('profile.logout', '退出登录')}
          </span>
        </motion.button>
      </div>
    </StudentShell>
  );
}
