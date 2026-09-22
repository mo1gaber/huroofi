import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { Lock, GraduationCap } from 'lucide-react';
import { useAuth } from '../../providers/AuthProvider';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import toast from 'react-hot-toast';
import type { UserRole } from '../../types';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type FormValues = z.infer<typeof schema>;

const dashboardMap: Record<UserRole, string> = {
  admin: '/admin', teacher: '/teacher', student: '/student',
};

export default function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: FormValues) {
    try {
      await updatePassword(values.password);
      toast.success('Password updated successfully!');
      if (user) navigate(dashboardMap[user.role]);
      else navigate('/login');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to update password');
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-100">Nour Al-Bayan</span>
        </div>

        <h2 className="text-3xl font-bold text-gray-100 mb-2">Set new password</h2>
        <p className="text-gray-500 mb-8">Choose a strong password for your account.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="New Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            leftIcon={<Lock className="h-4 w-4" />}
            {...register('password')}
          />
          <Input
            label="Confirm Password"
            type="password"
            placeholder="••••••••"
            error={errors.confirmPassword?.message}
            leftIcon={<Lock className="h-4 w-4" />}
            {...register('confirmPassword')}
          />
          <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
