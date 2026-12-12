import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Input, Button } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: 'aisha@northwind.io', password: 'demo123' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      await login(data.email, data.password);
      toast.success('Welcome back!');
      navigate('/app/dashboard');
    } catch (err: any) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.error || err.response?.data?.message || '';
      if (status === 429) {
        toast.error('Too many login attempts. Please try again later.');
      } else if (/suspend/i.test(serverMsg)) {
        toast.error(serverMsg || 'This account has been suspended. Please contact an administrator.');
      } else {
        toast.error(serverMsg || 'Login failed. Check your credentials.');
      }
    }
  };

  return (
    <AuthLayout title="Sign in to your account" subtitle="Welcome back. Enter your credentials to continue.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label="Email"
          type="email"
          placeholder="you@company.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type={showPwd ? 'text' : 'password'}
          placeholder="••••••••"
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowPwd((p) => !p)} className="hover:text-ink-600" aria-label="Toggle password">
              {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-ink-600 dark:text-ink-300">
            <input type="checkbox" className="rounded border-ink-300 text-primary-600 focus:ring-primary-500" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-primary-600 hover:underline font-medium">Forgot password?</Link>
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Sign in
        </Button>
      </form>
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-ink-200 dark:border-ink-700" /></div>
        <div className="relative flex justify-center"><span className="bg-ink-50 dark:bg-ink-900 px-3 text-xs text-ink-400">or continue with</span></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="md" onClick={() => toast('SSO coming soon', { icon: '🔐' })}>SSO</Button>
        <Button variant="outline" size="md" onClick={() => toast('Google coming soon', { icon: '🔍' })}>Google</Button>
      </div>
      <p className="mt-8 text-center text-sm text-ink-500 dark:text-ink-400">
        Don't have an account? <Link to="/register" className="text-primary-600 font-semibold hover:underline">Create one</Link>
      </p>
    </AuthLayout>
  );
}
