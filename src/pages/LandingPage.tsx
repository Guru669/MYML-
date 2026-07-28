import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu, Menu, X, ArrowRight, Check, BrainCircuit, Database, Target,
  Sparkles, BarChart3, ShieldCheck, Zap, LineChart, Boxes, Star, ChevronDown,
} from 'lucide-react';
import { Button, ThemeSwitcher } from '../components/ui';
import { Footer } from '../components/layout/Footer';
import { PRICING_PLANS, FAQS, TESTIMONIALS, STATS, APP_NAME } from '../constants';
import { cn } from '../utils';

const features = [
  { icon: Database, title: 'Dataset Management', desc: 'Upload, preview, profile, and clean data with built-in quality scoring and versioning.' },
  { icon: BrainCircuit, title: 'Model Training', desc: 'Train with 10+ algorithms, tune hyperparameters visually, and watch live training logs.' },
  { icon: Sparkles, title: 'AutoML', desc: 'Automatically search, compare, and rank models on a live leaderboard with recommendations.' },
  { icon: Target, title: 'Evaluation', desc: 'Accuracy, precision, recall, F1, ROC curves, confusion matrices, and feature importance.' },
  { icon: BarChart3, title: 'Visualizations', desc: 'Histograms, scatter plots, heatmaps, and correlation matrices — all interactive.' },
  { icon: Boxes, title: 'Model Management', desc: 'Version, deploy, and govern models with full metadata and one-click rollback.' },
  { icon: ShieldCheck, title: 'Enterprise Security', desc: 'SSO, audit logs, role-based access, and on-prem deployment for full compliance.' },
  { icon: Zap, title: 'Real-time Predictions', desc: 'Single or batch predictions with history, confidence scores, and CSV export.' },
];

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-ink-50 dark:bg-ink-900 text-ink-900 dark:text-ink-100 overflow-x-hidden">
      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-3">
          <div className="glass rounded-2xl px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl gradient-bg flex items-center justify-center shadow-glow">
                <Cpu className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-lg">{APP_NAME}</span>
            </Link>
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((l) => (
                <a key={l.href} href={l.href} className="text-sm font-medium text-ink-600 dark:text-ink-300 hover:text-primary-600 transition">{l.label}</a>
              ))}
            </nav>
            <div className="hidden md:flex items-center gap-3">
              <ThemeSwitcher />
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Sign in</Button>
              <Button size="sm" onClick={() => navigate('/register')} rightIcon={<ArrowRight className="h-4 w-4" />}>Get started</Button>
            </div>
            <div className="flex md:hidden items-center gap-2">
              <ThemeSwitcher />
              <button onClick={() => setMobileOpen((p) => !p)} className="rounded-xl p-2 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Menu">
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="md:hidden mt-2 glass rounded-2xl p-4 space-y-2"
              >
                {navLinks.map((l) => (
                  <a key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-ink-100 dark:hover:bg-ink-800 text-sm font-medium">{l.label}</a>
                ))}
                <div className="flex gap-2 pt-2 border-t border-ink-200/50 dark:border-ink-700/50">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate('/login')}>Sign in</Button>
                  <Button size="sm" className="flex-1" onClick={() => navigate('/register')}>Get started</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28">
        <div className="absolute inset-0 grid-pattern opacity-40 dark:opacity-20" />
        <div className="absolute top-20 left-1/2 -translate-x-1/2 h-72 w-[40rem] max-w-full rounded-full bg-primary-500/20 dark:bg-primary-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium text-ink-600 dark:text-ink-300 mb-6"
          >
            <span className="flex h-2 w-2 rounded-full bg-success-500 animate-pulse" />
            New: AutoML leaderboard with one-click deploy
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.05]"
          >
            Build, train & deploy
            <br />
            <span className="gradient-text">machine learning models</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 max-w-2xl mx-auto text-lg text-ink-500 dark:text-ink-400"
          >
            {APP_NAME} is the enterprise platform that takes you from raw data to production-ready models — with visual pipelines, AutoML, and full governance.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Button size="lg" onClick={() => navigate('/register')} rightIcon={<ArrowRight className="h-5 w-5" />}>
              Start building free
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/app/dashboard')} leftIcon={<LineChart className="h-5 w-5" />}>
              View live demo
            </Button>
          </motion.div>
          <p className="mt-4 text-xs text-ink-400">No credit card required · Free forever plan</p>

          {/* Hero preview card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="mt-16 mx-auto max-w-5xl"
          >
            <div className="glass-card p-2 sm:p-3 shadow-glass-dark">
              <div className="rounded-2xl bg-ink-900 dark:bg-ink-950 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-800">
                  <span className="h-3 w-3 rounded-full bg-danger-500" />
                  <span className="h-3 w-3 rounded-full bg-warning-500" />
                  <span className="h-3 w-3 rounded-full bg-success-500" />
                  <span className="ml-3 text-xs text-ink-400">mystudio.app/dashboard</span>
                </div>
                <div className="grid grid-cols-12 gap-0">
                  <div className="col-span-3 hidden sm:block border-r border-ink-800 p-4 space-y-2">
                    {['Dashboard', 'Datasets', 'Training', 'AutoML', 'Reports'].map((s, i) => (
                      <div key={s} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-xs', i === 0 ? 'bg-primary-500/20 text-primary-300' : 'text-ink-400')}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />{s}
                      </div>
                    ))}
                  </div>
                  <div className="col-span-12 sm:col-span-9 p-4 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      {['Datasets', 'Models', 'Accuracy'].map((m, i) => (
                        <div key={m} className="rounded-xl bg-ink-800/60 p-3">
                          <p className="text-[10px] text-ink-400">{m}</p>
                          <p className="text-lg font-bold text-white mt-1">{['7', '6', '91.4%'][i]}</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl bg-ink-800/60 p-4 h-40 flex items-end gap-2">
                      {[40, 65, 50, 80, 60, 90, 75, 95].map((h, i) => (
                        <motion.div
                          key={i}
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          transition={{ duration: 0.6, delay: 0.8 + i * 0.08 }}
                          className="flex-1 rounded-t-md gradient-bg"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-ink-200/50 dark:border-ink-700/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="text-center"
            >
              <p className="text-3xl sm:text-4xl font-extrabold gradient-text">{s.value}</p>
              <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide">Features</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold">Everything you need for ML workflows</h2>
            <p className="mt-3 text-ink-500 dark:text-ink-400">From raw data to deployed models — one platform, every step.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: (i % 4) * 0.08 }}
                whileHover={{ y: -6 }}
                className="glass-card p-6 group hover:shadow-glow transition-shadow"
              >
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <f.icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                </div>
                <h3 className="font-bold text-lg">{f.title}</h3>
                <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 sm:py-28 bg-ink-100/50 dark:bg-ink-800/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide">Testimonials</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold">Loved by data teams worldwide</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="glass-card p-6"
              >
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className="h-4 w-4 fill-warning-500 text-warning-500" />
                  ))}
                </div>
                <p className="text-ink-700 dark:text-ink-200 leading-relaxed">"{t.quote}"</p>
                <div className="mt-5 flex items-center gap-3">
                  {t.avatar ? (
                    <img src={t.avatar} alt={t.name} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full gradient-bg" />
                  )}
                  <div>
                    <p className="font-semibold text-sm">{t.name}</p>
                    <p className="text-xs text-ink-500 dark:text-ink-400">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide">Pricing</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold">Simple, transparent pricing</h2>
            <p className="mt-3 text-ink-500 dark:text-ink-400">Start free. Upgrade when you're ready.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
            {PRICING_PLANS.map((p, i) => (
              <motion.div
                key={p.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className={cn(
                  'glass-card p-7 relative',
                  p.highlight && 'ring-2 ring-primary-500 shadow-glow',
                )}
              >
                {p.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full gradient-bg px-3 py-1 text-xs font-bold text-white">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-bold">{p.name}</h3>
                <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{p.description}</p>
                <div className="mt-5 flex items-end gap-1">
                  {p.price === null ? (
                    <span className="text-4xl font-extrabold">Custom</span>
                  ) : (
                    <>
                      <span className="text-4xl font-extrabold">${p.price}</span>
                      <span className="text-sm text-ink-400 mb-1">/{p.period}</span>
                    </>
                  )}
                </div>
                <Button
                  className="mt-6 w-full"
                  variant={p.highlight ? 'primary' : 'outline'}
                  onClick={() => navigate('/register')}
                >
                  {p.cta}
                </Button>
                <ul className="mt-6 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
                      <Check className="h-4 w-4 text-success-500 shrink-0 mt-0.5" /> {f}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 sm:py-28 bg-ink-100/50 dark:bg-ink-800/30">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide">FAQ</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold">Frequently asked questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((f, i) => (
              <div key={i} className="glass-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left"
                >
                  <span className="font-semibold">{f.q}</span>
                  <ChevronDown className={cn('h-5 w-5 text-ink-400 shrink-0 transition', openFaq === i && 'rotate-180')} />
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-5 text-sm text-ink-500 dark:text-ink-400">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl gradient-bg p-10 sm:p-16 text-center text-white">
            <div className="absolute inset-0 grid-pattern opacity-20" />
            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-bold">Ready to ship your next model?</h2>
              <p className="mt-3 text-white/80 max-w-xl mx-auto">Join 8,500+ teams building on {APP_NAME}. Start free, no credit card required.</p>
              <Button size="lg" variant="secondary" className="mt-8 bg-white text-primary-700 hover:bg-ink-50" onClick={() => navigate('/register')} rightIcon={<ArrowRight className="h-5 w-5" />}>
                Get started for free
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
