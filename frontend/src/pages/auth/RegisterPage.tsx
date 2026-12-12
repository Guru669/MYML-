import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, Check } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Input, Button } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(10, 'Password must be at least 10 characters'),
  terms: z.boolean().refine((v) => v, 'You must accept the terms'),
});

type FormData = z.infer<typeof schema>;

const pwdChecks = [
  { label: '10+ characters', test: (v: string) => v.length >= 10 },
  { label: 'Uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Number', test: (v: string) => /\d/.test(v) },
];

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);
  const [pwd, setPwd] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', terms: false },
  });
  const passwordRegistration = register('password');

  const onSubmit = async (data: FormData) => {
    try {
      await registerUser(data.name, data.email, data.password);
      toast.success('Account created! Welcome to MyML Studio.');
      navigate('/app/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Registration failed. Try again.';
      toast.error(msg);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start building ML models in minutes. Free forever plan included.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label="Full name"
          placeholder="Jane Doe"
          leftIcon={<User className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Work email"
          type="email"
          placeholder="you@company.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />
        <div>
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
            {...passwordRegistration}
            onChange={(e) => {
              passwordRegistration.onChange(e);
              setPwd(e.target.value);
            }}
          />
          <div className="mt-2 flex flex-wrap gap-3">
            {pwdChecks.map((c) => {
              const ok = c.test(pwd);
              return (
                <span key={c.label} className={`inline-flex items-center gap-1 text-xs ${ok ? 'text-success-600' : 'text-ink-400'}`}>
                  <Check className="h-3 w-3" /> {c.label}
                </span>
              );
            })}
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
          <input type="checkbox" {...register('terms')} className="mt-0.5 rounded border-ink-300 text-primary-600 focus:ring-primary-500" />
          <span>I agree to the <a href="#" className="text-primary-600 hover:underline">Terms</a> and <a href="#" className="text-primary-600 hover:underline">Privacy Policy</a></span>
        </label>
        {errors.terms && <p className="text-xs text-danger-500 -mt-2">{errors.terms.message}</p>}
        <Button type="submit" className="w-full" loading={isSubmitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Create account
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-ink-500 dark:text-ink-400">
        Already have an account? <Link to="/login" className="text-primary-600 font-semibold hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
