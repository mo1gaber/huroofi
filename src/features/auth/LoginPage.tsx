import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../providers/AuthProvider';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { BayanLogoImg } from '../../components/brand/BayanLogoImg';
import type { UserRole } from '../../types';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const dashboardMap: Record<UserRole, string> = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
};

const LANGUAGES = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
] as const;

export default function LoginPage() {
  const { signIn } = useAuth();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (user) {
    return <Navigate to={dashboardMap[user.role]} replace />;
  }

  async function onSubmit(values: LoginFormValues) {
    try {
      await signIn(values.email, values.password);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Invalid login credentials')) {
        toast.error(t('auth.invalid_credentials', '邮箱或密码不正确'));
      } else if (msg.includes('Email not confirmed')) {
        toast.error(t('auth.email_not_confirmed', '请先验证您的邮箱'));
      } else {
        toast.error(t('auth.login_error', '登录失败，请重试'));
      }
    }
  }

  return (
    <div
      className="min-h-[100dvh] flex overflow-hidden"
      style={{ backgroundColor: '#111315' }}
    >
      {/* ── Left hero panel (desktop only) ── */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="hidden lg:flex lg:w-5/12 relative flex-col items-center justify-center p-14"
        style={{
          background:
            'linear-gradient(160deg, #1a1c1e 0%, #111315 50%, #1f1a10 100%)',
          borderRight: '1px solid rgba(216,182,108,0.12)',
        }}
      >
        {/* Ambient glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 40%, rgba(216,182,108,0.08) 0%, transparent 70%)',
          }}
        />

        {/* Decorative corner circles */}
        <div
          aria-hidden="true"
          className="absolute top-8 right-8 h-20 w-20 rounded-full border opacity-10"
          style={{ borderColor: '#D8B66C' }}
        />
        <div
          aria-hidden="true"
          className="absolute bottom-8 left-8 h-28 w-28 rounded-full border opacity-8"
          style={{ borderColor: '#D8B66C' }}
        />

        <div className="relative text-center max-w-xs">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex justify-center mb-8"
          >
            <BayanLogoImg variant="dark" size={110} />
          </motion.div>

          {/* Brand name */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            style={{
              color: '#FFFFFF',
              fontFamily: '"Noto Serif SC", serif',
              fontSize: '1.8rem',
              fontWeight: 700,
              letterSpacing: '0.15em',
            }}
          >
            百言教育
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.65 }}
            className="mt-3 text-sm"
            style={{ color: '#D8B66C', letterSpacing: '0.08em', fontFamily: 'Inter, sans-serif' }}
          >
            Arabic Quest
          </motion.p>

          {/* Divider */}
          <div
            className="my-8 h-px w-24 mx-auto"
            style={{ background: 'linear-gradient(90deg, transparent, #D8B66C55, transparent)' }}
          />

          {/* Feature bullets */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.75 }}
            className="space-y-3 text-left"
          >
            {[
              { emoji: '📖', zh: '现代标准阿拉伯语' },
              { emoji: '🗣️', zh: '埃及方言' },
              { emoji: '🏆', zh: '每周挑战与奖励' },
              { emoji: '📊', zh: '智能学习追踪' },
            ].map(({ emoji, zh }) => (
              <div key={zh} className="flex items-center gap-3">
                <span className="text-lg">{emoji}</span>
                <span
                  style={{
                    color: '#B8B8B8',
                    fontFamily: '"Noto Serif SC", serif',
                    fontSize: '0.875rem',
                  }}
                >
                  {zh}
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </motion.div>

      {/* ── Right: Login form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative">
        {/* Language switcher */}
        <div className="absolute top-6 right-6 flex items-center gap-2">
          <Globe className="h-4 w-4" style={{ color: '#D8B66C' }} />
          <div className="flex gap-1">
            {LANGUAGES.map(({ code, label }) => (
              <button
                key={code}
                onClick={() => { localStorage.setItem('aq-language', code); i18n.changeLanguage(code); }}
                className="px-2 py-1 rounded-md text-xs font-medium transition-colors"
                style={{
                  backgroundColor:
                    i18n.language === code
                      ? 'rgba(216,182,108,0.2)'
                      : 'transparent',
                  color: i18n.language === code ? '#D8B66C' : '#777777',
                  border:
                    i18n.language === code
                      ? '1px solid rgba(216,182,108,0.4)'
                      : '1px solid transparent',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:hidden flex flex-col items-center mb-8"
        >
          <BayanLogoImg variant="dark" size={80} />
          <p
            className="mt-3"
            style={{
              color: '#FFFFFF',
              fontFamily: '"Noto Serif SC", serif',
              fontSize: '1.4rem',
              fontWeight: 700,
              letterSpacing: '0.15em',
            }}
          >
            百言教育
          </p>
        </motion.div>

        {/* Form card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="w-full max-w-sm"
        >
          <div className="mb-8">
            <h1
              className="text-2xl font-bold mb-1"
              style={{
                color: '#FFFFFF',
                fontFamily: '"Noto Serif SC", serif',
              }}
            >
              {t('auth.welcome_back', '欢迎回来')}
            </h1>
            <p className="text-sm" style={{ color: '#777777' }}>
              {t('auth.subtitle', '继续您的阿拉伯语学习之旅')}
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium mb-2"
                style={{ color: '#B8B8B8' }}
              >
                {t('auth.email', '邮箱')}
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                  style={{ color: '#555' }}
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  placeholder="you@example.com"
                  className="input-dark w-full pl-10 pr-4 py-3 text-sm"
                  aria-invalid={!!errors.email}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs" style={{ color: '#EF4444' }}>
                  {t('auth.invalid_email', '请输入有效的邮箱地址')}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium mb-2"
                style={{ color: '#B8B8B8' }}
              >
                {t('auth.password', '密码')}
              </label>
              <div className="relative">
                <Lock
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                  style={{ color: '#555' }}
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="••••••••"
                  className="input-dark w-full pl-10 pr-11 py-3 text-sm"
                  aria-invalid={!!errors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
                  style={{ color: '#555' }}
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs" style={{ color: '#EF4444' }}>
                  {t('auth.password_min', '密码至少6位')}
                </p>
              )}
            </div>

            {/* Forgot password */}
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs transition-colors hover:opacity-80"
                style={{ color: '#D8B66C' }}
              >
                {t('auth.forgot_password', '忘记密码？')}
              </Link>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold w-full py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? t('common.loading', '登录中...')
                : t('auth.sign_in', '登录')}
            </button>
          </form>

          {/* Register link */}
          <p className="mt-6 text-center text-sm" style={{ color: '#777777' }}>
            {t('auth.no_account', '还没有账户？')}{' '}
            <Link
              to="/register"
              className="font-medium transition-colors hover:opacity-80"
              style={{ color: '#D8B66C' }}
            >
              {t('auth.sign_up', '立即注册')}
            </Link>
          </p>

          {/* Bayan center note */}
          <div
            className="mt-6 p-3 rounded-xl text-center text-xs"
            style={{
              background: 'rgba(216,182,108,0.06)',
              border: '1px solid rgba(216,182,108,0.18)',
              color: '#777777',
            }}
          >
            <span style={{ color: '#D8B66C' }}>🎓 </span>
            {t('auth.bayan_subtitle', '百言教育学员请直接使用管理员提供的账号登录')}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
