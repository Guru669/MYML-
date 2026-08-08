import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cpu, ArrowLeft } from 'lucide-react';
import { ThemeSwitcher } from '../components/ui';
import { APP_NAME } from '../constants';

export function AuthLayout({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-ink-50 dark:bg-ink-900">
      {/* Left brand panel */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 bg-ink-900 text-white overflow-hidden">
        <div className="absolute inset-0 gradient-bg opacity-90" />
        <div className="absolute inset-0 grid-pattern opacity-20" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-accent-500/30 blur-3xl" />
        <div className="relative">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
              <Cpu className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg">{APP_NAME}</span>
          </Link>
        </div>
        <div className="relative">
          <h2 className="text-4xl font-bold leading-tight">The enterprise platform for machine learning.</h2>
          <p className="mt-4 text-white/80 max-w-md">From raw data to deployed models — visual pipelines, AutoML, and full governance in one place.</p>
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[['2.4M+', 'Models trained'], ['8,500+', 'Active teams'], ['99.99%', 'Uptime SLA']].map(([v, l]) => (
              <div key={l}>
                <p className="text-2xl font-bold">{v}</p>
                <p className="text-xs text-white/70 mt-1">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} {APP_NAME}</p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-primary-600 transition">
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
          <ThemeSwitcher />
        </div>
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-md"
          >
            <div className="lg:hidden flex items-center gap-2.5 mb-8">
              <div className="h-10 w-10 rounded-xl gradient-bg flex items-center justify-center">
                <Cpu className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-lg text-ink-900 dark:text-ink-50">{APP_NAME}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink-900 dark:text-ink-50">{title}</h1>
            <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
