import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle, GraduationCap } from 'lucide-react';
import { useAuth } from '../../providers/AuthProvider';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import toast from 'react-hot-toast';

const schema = z.object({
  email: z.string().email('Please enter a valid email'),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: FormValues) {
    try {
      await sendPasswordReset(values.email);
      setSent(true);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to send reset email');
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

        {sent ? (
          <div className="text-center">
            <div className="inline-flex p-4 rounded-2xl bg-emerald-500/10 mb-6">
              <CheckCircle className="h-12 w-12 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-100 mb-2">Check your email</h2>
            <p className="text-gray-500 mb-8">
              We've sent password reset instructions to your email address.
            </p>
            <Link to="/login">
              <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />} className="w-full">
                Back to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-3xl font-bold text-gray-100 mb-2">Forgot password?</h2>
            <p className="text-gray-500 mb-8">Enter your email and we'll send reset instructions.</p>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                error={errors.email?.message}
                leftIcon={<Mail className="h-4 w-4" />}
                {...register('email')}
              />
              <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
                Send Reset Instructions
              </Button>
            </form>

            <Link
              to="/login"
              className="flex items-center justify-center gap-2 mt-6 text-sm text-gray-400 hover:text-gray-200 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
