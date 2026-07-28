import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui';
import { cn } from '../../utils';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { refs.current[0]?.focus(); }, []);

  const handleChange = (i: number, v: string) => {
    if (!/^\d?$/.test(v)) return;
    const next = [...code];
    next[i] = v;
    setCode(next);
    if (v && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKey = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.join('').length !== 6) {
      toast.error('Enter the 6-digit code');
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
    toast.success('Email verified!');
    navigate('/app/dashboard');
  };

  return (
    <AuthLayout title="Verify your email" subtitle="We sent a 6-digit code to your email. Enter it below.">
      <form onSubmit={onSubmit} className="space-y-6">
        <div className="flex justify-center gap-2 sm:gap-3">
          {code.map((d, i) => (
            <input
              key={i}
              ref={(el) => { refs.current[i] = el; }}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKey(i, e)}
              inputMode="numeric"
              maxLength={1}
              aria-label={`Digit ${i + 1}`}
              className={cn(
                'h-14 w-12 sm:h-16 sm:w-14 rounded-xl border bg-white/70 dark:bg-ink-900/60 text-center text-2xl font-bold text-ink-900 dark:text-ink-50 transition',
                d ? 'border-primary-500 ring-2 ring-primary-500/20' : 'border-ink-200 dark:border-ink-700',
                'focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none',
              )}
            />
          ))}
        </div>
        <Button type="submit" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>Verify email</Button>
      </form>
      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-ink-500">
        <ShieldCheck className="h-4 w-4" /> Didn't get the code? <button onClick={() => toast('Code resent')} className="text-primary-600 font-semibold hover:underline">Resend</button>
      </div>
      <Link to="/login" className="mt-8 inline-block text-sm text-ink-500 hover:text-primary-600 transition">Back to sign in</Link>
    </AuthLayout>
  );
}
