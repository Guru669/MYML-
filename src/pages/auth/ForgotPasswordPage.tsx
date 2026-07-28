import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Mail, ArrowRight, ArrowLeft } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Input, Button } from '../../components/ui';

const schema = z.object({ email: z.string().email('Enter a valid email') });
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    await new Promise((r) => setTimeout(r, 600));
    toast.success('Reset link sent to ' + data.email);
    setSent(true);
  };

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email and we'll send you a reset link.">
      {sent ? (
        <div className="text-center space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-success-100 dark:bg-success-500/20 flex items-center justify-center">
            <Mail className="h-7 w-7 text-success-600" />
          </div>
          <p className="text-ink-700 dark:text-ink-200">Check your inbox for the reset link. It expires in 15 minutes.</p>
          <Link to="/reset-password">
            <Button variant="outline" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>Enter code manually</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input label="Email" type="email" placeholder="you@company.com" leftIcon={<Mail className="h-4 w-4" />} error={errors.email?.message} {...register('email')} />
          <Button type="submit" className="w-full" loading={isSubmitting} rightIcon={<ArrowRight className="h-4 w-4" />}>Send reset link</Button>
        </form>
      )}
      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-primary-600 transition">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
    </AuthLayout>
  );
}
