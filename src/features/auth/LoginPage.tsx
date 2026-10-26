import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Navigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../../providers/AuthProvider';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import toast from 'react-hot-toast';
import type { UserRole } from '../../types';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const dashboardMap: Record<UserRole, string> = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
};

export default function LoginPage() {
  const { signIn } = useAuth();
  const { user } = useAuthStore();
  const navigate = useNavigate();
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
    } catch (error: any) {
      let message = error?.message;
      if (!message || message === '{}' || message === '[object Object]') {
        message = 'بيانات الدخول غير صحيحة أو الحساب غير مفعل.';
      } else if (message.includes('Invalid login credentials')) {
        message = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
      }
      toast.error(message);
    }
  }

  return (
    <div className="min-h-[100dvh] flex overflow-hidden" style={{ background: '#0a0404' }}>

      {/* Left: Hero — Chinese Theme */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col items-center justify-center p-12" style={{ background: 'linear-gradient(135deg, #6b0000 0%, #a00000 40%, #7a0000 70%, #2a0000 100%)' }}>
        {/* Decorative blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -left-32 h-80 w-80 rounded-full opacity-30 blur-3xl" style={{ background: '#D4A017' }} />
          <div className="absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-10 blur-3xl" style={{ background: '#FFD700' }} />
          <div className="absolute -bottom-32 -right-32 h-80 w-80 rounded-full opacity-20 blur-3xl" style={{ background: '#C0392B' }} />
          {/* Chinese lantern decorative circles */}
          <div className="absolute top-8 right-8 h-16 w-16 rounded-full border-2 opacity-20" style={{ borderColor: '#D4A017' }} />
          <div className="absolute top-12 right-12 h-8 w-8 rounded-full border opacity-30" style={{ borderColor: '#D4A017' }} />
          <div className="absolute bottom-8 left-8 h-20 w-20 rounded-full border-2 opacity-15" style={{ borderColor: '#D4A017' }} />
        </div>

        <div className="relative text-center max-w-md">
          {/* Logo */}
          <div className="inline-flex rounded-full mb-6 shadow-2xl overflow-hidden border-2" style={{ borderColor: 'rgba(212,160,23,0.4)', width: '120px', height: '120px' }}>
            <img src="/logo.png" alt="Baiyan Education" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = '/icons/icon.svg'; }} />
          </div>

          {/* Chinese title */}
          <h1 className="text-5xl font-extrabold text-white mb-1 leading-tight tracking-tight">
            百言教育
          </h1>
          <p className="text-xl font-semibold mb-2" style={{ color: '#D4A017' }}>
            Baiyan Education
          </p>
          <p className="text-sm mb-3" style={{ color: 'rgba(255,200,100,0.8)' }}>
            بويا للخدمات التعليمية
          </p>

          {/* Chinese subtitle */}
          <p className="text-sm leading-relaxed max-w-xs mx-auto" style={{ color: 'rgba(255,220,150,0.75)' }}>
            专为中文母语者设计的阿拉伯语教育中心<br />
            MSA (الفصحى) &amp; Egyptian Arabic (العامية)
          </p>

          {/* Stats */}
          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              { label: '学生 / Ṭullāb', value: '200+' },
              { label: '教师 / Muʿallimūn', value: '12+' },
              { label: '课程 / Dawrāt', value: '6+' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="backdrop-blur-sm rounded-xl p-3.5 border"
                style={{ background: 'rgba(212,160,23,0.12)', borderColor: 'rgba(212,160,23,0.3)' }}
              >
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-xs text-center mt-0.5" style={{ color: '#D4A017' }}>{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Chinese decorative divider */}
          <div className="mt-10 flex items-center justify-center gap-3 opacity-40">
            <div className="h-px flex-1" style={{ background: '#D4A017' }} />
            <span style={{ color: '#D4A017' }} className="text-lg">❋</span>
            <div className="h-px flex-1" style={{ background: '#D4A017' }} />
          </div>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-full border border-gray-700 shadow-sm overflow-hidden shrink-0">
              <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
            <span className="text-xl font-bold text-gray-100">百言教育 (Baiyan)</span>
          </div>

          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-5 w-5" style={{ color: '#D4A017' }} />
            <span className="text-sm font-medium" style={{ color: '#D4A017' }}>مرحباً بك — Welcome back</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-100 mb-2">Sign in</h2>
          <p className="text-gray-500 mb-8">Enter your credentials to access your dashboard.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Email address"
              type="email"
              placeholder="you@edu.com"
              error={errors.email?.message}
              leftIcon={<Mail className="h-4 w-4" />}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              error={errors.password?.message}
              leftIcon={<Lock className="h-4 w-4" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('password')}
            />

            <div className="flex justify-end">
              <a href="/forgot-password" className="text-sm transition-colors" style={{ color: '#D4A017' }}>
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl font-bold text-white text-base transition-all duration-200 shadow-lg disabled:opacity-60 cursor-pointer"
              style={{
                background: isSubmitting
                  ? '#7a0000'
                  : 'linear-gradient(135deg, #a00000 0%, #C0392B 100%)',
                boxShadow: '0 4px 24px rgba(160,0,0,0.4)',
              }}
            >
              {isSubmitting ? '...' : 'Sign In — تسجيل الدخول'}
            </button>
          </form>

          {/* Bottom branding */}
          <p className="text-center text-xs text-gray-600 mt-8">
            © 2025 百言教育 — Baiyan Education
          </p>
        </div>
      </div>
    </div>
  );
}
