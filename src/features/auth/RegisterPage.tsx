import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { BayanLogoImg } from '../../components/brand/BayanLogoImg';
import toast from 'react-hot-toast';
import type { UserRole } from '../../types';

const registerSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  confirm_password: z.string().min(6),
}).refine((d) => d.password === d.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

type RegisterForm = z.infer<typeof registerSchema>;

const dashboardMap: Record<UserRole, string> = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
};

export default function RegisterPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  if (user) return <Navigate to={dashboardMap[user.role]} replace />;

  async function onSubmit(values: RegisterForm) {
    try {
      const { error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            full_name: values.full_name,
            role: 'student',
          },
        },
      });
      if (error) throw error;
      toast.success(t('auth.register_success', '注册成功！请查收验证邮件'));
      navigate('/login');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('already registered')) {
        toast.error(t('auth.already_registered', '该邮箱已注册'));
      } else {
        toast.error(t('auth.register_error', '注册失败，请重试'));
      }
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-6 py-10"
      style={{ backgroundColor: '#111315' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <BayanLogoImg variant="dark" size={70} />
          <p className="mt-3" style={{
            color: '#FFFFFF',
            fontFamily: '"Noto Serif SC", serif',
            fontSize: '1.4rem',
            fontWeight: 700,
            letterSpacing: '0.15em',
          }}>
            百言教育
          </p>
        </div>

        <div className="mb-7">
          <h1 className="text-xl font-bold" style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}>
            {t('auth.create_account', '创建账户')}
          </h1>
          <p className="text-sm mt-1" style={{ color: '#777' }}>
            {t('auth.external_note', '独立学习者注册通道')}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Full name */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#B8B8B8' }}>
              {t('auth.full_name', '姓名')}
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#555' }} />
              <input
                type="text"
                {...register('full_name')}
                placeholder={t('auth.full_name_placeholder', '您的姓名')}
                className="input-dark w-full pl-10 pr-4 py-3 text-sm"
              />
            </div>
            {errors.full_name && <p className="mt-1 text-xs" style={{ color: '#EF4444' }}>姓名至少2个字符</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#B8B8B8' }}>
              {t('auth.email', '邮箱')}
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#555' }} />
              <input
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="input-dark w-full pl-10 pr-4 py-3 text-sm"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs" style={{ color: '#EF4444' }}>请输入有效邮箱</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#B8B8B8' }}>
              {t('auth.password', '密码')}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#555' }} />
              <input
                type={showPass ? 'text' : 'password'}
                {...register('password')}
                placeholder="••••••••"
                className="input-dark w-full pl-10 pr-11 py-3 text-sm"
              />
              <button type="button" onClick={() => setShowPass(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: '#555' }}>
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs" style={{ color: '#EF4444' }}>密码至少6位</p>}
          </div>

          {/* Confirm password */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#B8B8B8' }}>
              {t('auth.confirm_password', '确认密码')}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#555' }} />
              <input
                type={showPass ? 'text' : 'password'}
                {...register('confirm_password')}
                placeholder="••••••••"
                className="input-dark w-full pl-10 pr-4 py-3 text-sm"
              />
            </div>
            {errors.confirm_password && <p className="mt-1 text-xs" style={{ color: '#EF4444' }}>两次密码不一致</p>}
          </div>

          <button type="submit" disabled={isSubmitting}
            className="btn-gold w-full py-3 text-sm font-semibold disabled:opacity-50 mt-2">
            {isSubmitting ? t('common.loading', '注册中...') : t('auth.sign_up', '注册')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm" style={{ color: '#777' }}>
          {t('auth.have_account', '已有账户？')}{' '}
          <Link to="/login" className="font-medium hover:opacity-80" style={{ color: '#D8B66C' }}>
            {t('auth.sign_in', '登录')}
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
