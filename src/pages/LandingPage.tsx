import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu, Menu, X, ArrowRight, Check,
  Sparkles, ShieldCheck, Zap, Star, ChevronDown,
  Bot, User, Layers, Activity, Gauge,
  Clock, Server, Globe
} from 'lucide-react';
import { Button, ThemeSwitcher, Badge } from '../components/ui';
import { Footer } from '../components/layout/Footer';
import { PRICING_PLANS, FAQS, TESTIMONIALS, APP_NAME } from '../constants';
import { cn } from '../utils';

// --- Sub-components for the Premium look ---

function LiveTerminal() {
  const [lines, setMessages] = useState<string[]>([]);
  const allLines = [
    '> Loading dataset...',
    '✓ 52,431 rows detected',
    '> Cleaning data...',
    '✓ Missing values fixed',
    '> Vectorizing features...',
    '> Training Random Forest...',
    '████████████ 100%',
    'Accuracy: 98.72%',
    '> Deploying to production...',
    '✓ REST API live at v1/predict/churn'
  ];

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setMessages(prev => [...prev, allLines[i]].slice(-6));
      i = (i + 1) % allLines.length;
      if (i === 0) setMessages([]);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="rounded-xl bg-ink-950 border border-ink-800 p-4 font-mono text-[10px] sm:text-xs text-primary-400 shadow-2xl h-40 flex flex-col overflow-hidden">
      <div className="flex gap-1.5 mb-3">
        <div className="w-2.5 h-2.5 rounded-full bg-danger-500/50" />
        <div className="w-2.5 h-2.5 rounded-full bg-warning-500/50" />
        <div className="w-2.5 h-2.5 rounded-full bg-success-500/50" />
      </div>
      <div className="space-y-1">
        {lines.map((line, idx) => (
          <motion.p key={idx + line} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}>{line}</motion.p>
        ))}
        <motion.span animate={{ opacity: [0, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} className="inline-block w-1.5 h-3 bg-primary-500 ml-1" />
      </div>
    </div>
  );
}

function FloatingGlobe() {
  return (
    <div className="relative w-64 h-64 mx-auto">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 rounded-full border border-primary-500/20 flex items-center justify-center"
      >
        <Globe className="w-40 h-40 text-primary-500/20" />
        <div className="absolute top-10 left-10 h-2 w-2 rounded-full bg-primary-500 shadow-glow animate-pulse" />
        <div className="absolute bottom-20 right-5 h-2 w-2 rounded-full bg-secondary-500 shadow-glow animate-pulse" />
        <div className="absolute top-1/2 right-0 h-2 w-2 rounded-full bg-accent-500 shadow-glow animate-pulse" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-ink-50 via-transparent to-transparent dark:from-ink-900 pointer-events-none" />
    </div>
  );
}

function StatCounter({ value, label }: { value: string, label: string }) {
  const [displayValue, setDisplayValue] = useState("0");

  useEffect(() => {
    const num = parseInt(value.replace(/[^0-9]/g, ''));
    if (isNaN(num)) { setDisplayValue(value); return; }

    let start = 0;
    const end = num;
    const duration = 2000;
    const step = (end / duration) * 50;

    const timer = setInterval(() => {
      start += step;
      if (start >= end) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start).toLocaleString() + (value.includes('+') ? '+' : ''));
      }
    }, 50);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <div className="text-center p-6 rounded-3xl glass hover:bg-white/5 transition group">
      <p className="text-4xl font-black gradient-text group-hover:scale-110 transition-transform">{displayValue}</p>
      <p className="mt-2 text-sm font-bold text-ink-400 uppercase tracking-widest">{label}</p>
    </div>
  );
}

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
    <div className="min-h-screen bg-white dark:bg-ink-950 text-ink-900 dark:text-ink-100 overflow-x-hidden selection:bg-primary-500 selection:text-white">
      {/* Background Aurora */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-500/10 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary-500/10 blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50 transition-all duration-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-4">
          <div className="bg-white/70 dark:bg-ink-900/70 backdrop-blur-xl rounded-2xl px-4 sm:px-6 h-16 flex items-center justify-between border border-white/20 dark:border-ink-800 shadow-2xl">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl gradient-bg flex items-center justify-center shadow-glow group-hover:rotate-12 transition-transform">
                <Cpu className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">{APP_NAME}</span>
            </Link>
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((l) => (
                <a key={l.href} href={l.href} className="text-sm font-semibold text-ink-600 dark:text-ink-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">{l.label}</a>
              ))}
            </nav>
            <div className="hidden md:flex items-center gap-3">
              <ThemeSwitcher />
              <button onClick={() => navigate('/login')} className="text-sm font-bold hover:text-primary-500 transition px-4">Sign in</button>
              <Button size="sm" onClick={() => navigate('/register')} className="rounded-xl shadow-glow">Start building</Button>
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
                className="md:hidden mt-2 glass rounded-2xl p-4 space-y-2 mx-4 sm:mx-6 border border-white/20 dark:border-ink-800"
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
      <section className="relative pt-40 pb-20 sm:pt-52 sm:pb-32 overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="flex-1 text-center lg:text-left relative z-10">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-2 rounded-full bg-primary-500/10 border border-primary-500/20 px-4 py-1.5 text-xs font-bold text-primary-600 dark:text-primary-400 mb-8"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Next-Gen MLOps is here
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="text-5xl sm:text-7xl font-black tracking-tight leading-[0.95]"
              >
                Intelligence <br />
                <span className="gradient-text">orchestrated.</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="mt-8 max-w-xl mx-auto lg:mx-0 text-lg sm:text-xl text-ink-500 dark:text-ink-400 leading-relaxed font-medium"
              >
                Transform raw data into predictive power. {APP_NAME} provides the complete infrastructure to build, scale, and monitor production AI.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4"
              >
                <Button size="lg" onClick={() => navigate('/register')} className="w-full sm:w-auto shadow-glow-primary px-8 h-14">
                  Get Started for Free
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate('/app/dashboard')} className="w-full sm:w-auto bg-white/5 backdrop-blur h-14">
                  Explore Sandbox
                </Button>
              </motion.div>
              <div className="mt-8 flex items-center justify-center lg:justify-start gap-6">
                 <div className="flex -space-x-3">
                   {[1,2,3,4].map(i => (
                     <div key={i} className="h-9 w-9 rounded-full border-2 border-white dark:border-ink-950 bg-ink-200 dark:bg-ink-800 flex items-center justify-center text-[10px] font-bold">
                       <User className="w-4 h-4" />
                     </div>
                   ))}
                 </div>
                 <p className="text-xs text-ink-400 font-semibold uppercase tracking-widest">Trusted by 20k+ developers</p>
              </div>
            </div>

            <div className="flex-1 w-full relative">
              <motion.div
                initial={{ opacity: 0, rotateY: 20, scale: 0.8 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                className="relative perspective-1000"
              >
                <div className="glass-card !p-0 overflow-hidden shadow-2xl-strong border-primary-500/20 scale-105 lg:scale-110">
                   <div className="bg-ink-950 p-4 border-b border-white/5 flex items-center justify-between">
                     <div className="flex gap-2">
                        <div className="w-3 h-3 rounded-full bg-danger-500/80" />
                        <div className="w-3 h-3 rounded-full bg-warning-500/80" />
                        <div className="w-3 h-3 rounded-full bg-success-500/80" />
                     </div>
                     <Badge variant="neutral" className="bg-white/5 border-white/10 text-white/50 text-[10px]">Model Monitoring Live</Badge>
                   </div>
                   <div className="p-6 bg-ink-900 grid gap-4">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                           <p className="text-[10px] text-ink-400 font-bold uppercase">Accuracy</p>
                           <p className="text-xl font-black text-white">99.2%</p>
                        </div>
                        <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                           <p className="text-[10px] text-ink-400 font-bold uppercase">Latency</p>
                           <p className="text-xl font-black text-primary-400">14ms</p>
                        </div>
                        <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                           <p className="text-[10px] text-ink-400 font-bold uppercase">Drift</p>
                           <p className="text-xl font-black text-success-400">Low</p>
                        </div>
                      </div>
                      <div className="h-40 rounded-2xl bg-white/5 border border-white/5 flex items-end gap-1.5 p-4">
                         {[60,40,70,50,90,80,60,95,75,85].map((h, i) => (
                           <motion.div
                            key={i}
                            initial={{ height: 0 }}
                            animate={{ height: `${h}%` }}
                            transition={{ delay: 0.5 + i*0.05, duration: 1 }}
                            className="flex-1 bg-gradient-to-t from-primary-600 to-secondary-400 rounded-t-lg"
                           />
                         ))}
                      </div>
                      <LiveTerminal />
                   </div>
                </div>

                <motion.div
                  animate={{ y: [0, -20, 0] }}
                  transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                  className="absolute -top-10 -right-10 glass p-4 rounded-2xl shadow-xl border-primary-500/30"
                >
                  <Bot className="w-8 h-8 text-primary-500" />
                </motion.div>
                <motion.div
                  animate={{ y: [0, 20, 0] }}
                  transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                  className="absolute -bottom-10 -left-10 glass p-4 rounded-2xl shadow-xl border-secondary-500/30"
                >
                  <Activity className="w-8 h-8 text-secondary-500" />
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Logo Wall */}
      <div className="py-10 bg-white dark:bg-ink-950/50 border-y border-ink-200 dark:border-ink-800 relative overflow-hidden">
        <div className="flex whitespace-nowrap animate-scroll items-center gap-12 opacity-30 grayscale invert dark:invert-0">
          {[1,2,3,4,5,6,1,2,3,4,5,6].map((i, idx) => (
            <div key={idx} className="flex items-center gap-2 font-black text-2xl italic tracking-tighter">
              <Layers className="w-6 h-6" /> TECH_CORP_{i}
            </div>
          ))}
        </div>
      </div>

      {/* Animated Stats */}
      <section className="py-20 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCounter value="2.5M+" label="Predictions" />
            <StatCounter value="150K+" label="Datasets" />
            <StatCounter value="30K+" label="Users" />
            <StatCounter value="99.9%" label="Uptime" />
          </div>
        </div>
      </section>

      {/* Bento Grid Features */}
      <section id="features" className="py-24 sm:py-32 relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight mb-6 italic">Engineering <span className="text-primary-500">Excellence.</span></h2>
            <p className="text-lg text-ink-500 font-medium">Standardized MLOps workflows designed for high-performance teams.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-6 md:grid-rows-2 h-auto md:min-h-[600px]">
            <motion.div
              whileHover={{ y: -5 }}
              className="md:col-span-3 md:row-span-2 rounded-3xl glass-card p-8 bg-gradient-to-br from-primary-500/10 to-transparent flex flex-col justify-between group overflow-hidden"
            >
              <div className="relative z-10">
                <div className="h-14 w-14 rounded-2xl bg-primary-500 text-white flex items-center justify-center mb-6 shadow-glow-primary">
                   <Gauge className="w-8 h-8" />
                </div>
                <h3 className="text-3xl font-black mb-4 tracking-tight">AutoML Powerhouse</h3>
                <p className="text-ink-500 dark:text-ink-400 font-medium">Deploy state-of-the-art models in seconds. Our engine tests hundreds of configurations to find the optimal architecture for your specific data profile.</p>
              </div>
              <div className="mt-8 relative h-40">
                 <div className="absolute inset-x-0 bottom-0 p-4 bg-ink-950 rounded-2xl border border-white/10 group-hover:scale-105 transition-transform duration-500">
                    <div className="flex items-center justify-between mb-2">
                       <span className="text-[10px] text-white/50 font-bold uppercase">Leaderboard</span>
                       <span className="text-[10px] text-success-500 font-bold tracking-widest animate-pulse">OPTIMIZING...</span>
                    </div>
                    <div className="space-y-2">
                       <div className="h-1 bg-primary-500 w-full rounded-full" />
                       <div className="h-1 bg-white/10 w-[80%] rounded-full" />
                       <div className="h-1 bg-white/10 w-[60%] rounded-full" />
                    </div>
                 </div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -5 }}
              className="md:col-span-3 md:row-span-1 rounded-3xl glass-card p-8 bg-gradient-to-r from-secondary-500/10 to-transparent flex items-center gap-8 overflow-hidden group"
            >
              <div className="flex-1">
                <h3 className="text-2xl font-black mb-2 tracking-tight">Live Monitoring</h3>
                <p className="text-sm text-ink-500 dark:text-ink-400 font-medium">Drift detection and performance alerts standard on every endpoint.</p>
              </div>
              <div className="shrink-0">
                 <Activity className="w-16 h-16 text-secondary-500 opacity-20 group-hover:scale-125 group-hover:opacity-50 transition-all duration-500" />
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -5 }}
              className="md:col-span-1 md:row-span-1 rounded-3xl glass-card p-6 flex flex-col items-center justify-center text-center gap-4 bg-ink-50 dark:bg-white/5 border-none"
            >
               <ShieldCheck className="w-10 h-10 text-accent-500" />
               <p className="text-xs font-black uppercase tracking-widest">SOC-2 Ready</p>
            </motion.div>

            <motion.div
              whileHover={{ y: -5 }}
              className="md:col-span-2 md:row-span-1 rounded-3xl glass-card p-6 bg-gradient-to-br from-success-500/5 to-transparent relative group"
            >
               <div className="absolute top-4 right-4">
                 <div className="h-2 w-2 rounded-full bg-success-500 animate-ping" />
               </div>
               <h3 className="font-black text-xl mb-1 tracking-tight italic text-success-600">One-Click</h3>
               <p className="text-xs text-ink-500 font-bold uppercase tracking-tighter">REST API Generation</p>
               <div className="mt-4 flex items-center gap-2">
                 <code className="text-[9px] bg-white dark:bg-black/40 px-2 py-1 rounded border border-black/5 dark:border-white/5">POST /v1/p/churn</code>
                 <ArrowRight className="w-3 h-3 text-ink-400" />
               </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* AI Assistant Preview */}
      <section className="py-24 bg-ink-50 dark:bg-white/5 relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1">
             <h2 className="text-4xl sm:text-5xl font-black mb-6 leading-tight italic">Expert ML guidance, <br /><span className="gradient-text">built right in.</span></h2>
             <p className="text-lg text-ink-500 font-medium mb-8">Our AI consultant knows your datasets and models inside out. Ask for recommendations, debug training errors, or generate feature engineering scripts on the fly.</p>
             <div className="space-y-4">
                {['Hyperparameter suggestions', 'Automated data cleaning scripts', 'Theory & concept explanations'].map(f => (
                  <div key={f} className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-full bg-primary-500/20 flex items-center justify-center">
                       <Check className="w-3.5 h-3.5 text-primary-500" />
                    </div>
                    <span className="font-bold text-ink-600 dark:text-ink-300">{f}</span>
                  </div>
                ))}
             </div>
          </div>
          <div className="flex-1 w-full max-w-lg">
             <div className="rounded-3xl glass-card overflow-hidden shadow-2xl bg-white dark:bg-ink-950 p-0 border-primary-500/20">
                <div className="bg-gradient-to-r from-primary-600 to-secondary-600 p-4 text-white flex items-center gap-3">
                   <div className="h-8 w-8 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center"><Bot className="w-5 h-5" /></div>
                   <span className="font-bold text-sm">ML Assistant</span>
                </div>
                <div className="p-6 space-y-6 min-h-[300px]">
                   <div className="flex gap-3">
                      <div className="h-7 w-7 rounded-lg bg-ink-100 dark:bg-white/10 flex items-center justify-center shrink-0"><User className="w-4 h-4" /></div>
                      <div className="bg-ink-50 dark:bg-white/5 rounded-2xl rounded-tl-none p-3 text-sm font-medium">How can I improve my model accuracy?</div>
                   </div>
                   <motion.div initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} className="flex gap-3">
                      <div className="h-7 w-7 rounded-lg bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center shrink-0 text-primary-500"><Bot className="w-4 h-4" /></div>
                      <div className="bg-primary-500/5 border border-primary-500/10 rounded-2xl rounded-tl-none p-4 text-sm font-medium text-primary-700 dark:text-primary-300">
                         <p className="mb-2">Based on your dataset profile, I suggest:</p>
                         <ul className="space-y-1 text-xs list-disc list-inside">
                           <li>Remove outliers in 'age' column</li>
                           <li>Apply Log scaling to 'salary'</li>
                           <li>Increase Random Forest depth to 12</li>
                         </ul>
                      </div>
                   </motion.div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Global Infrastructure */}
      <section className="py-24 overflow-hidden relative">
         <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
            <h2 className="text-3xl font-black uppercase tracking-[0.3em] mb-16 opacity-30 italic">Global Infrastructure</h2>
            <FloatingGlobe />
            <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8">
               {[
                 { label: 'Latency', val: '< 20ms', icon: Clock },
                 { label: 'Reliability', val: '99.99%', icon: ShieldCheck },
                 { label: 'Compute', val: 'GPU Ready', icon: Server },
                 { label: 'Network', val: 'Global CDN', icon: Globe },
               ].map(s => (
                 <div key={s.label} className="flex flex-col items-center group">
                    <div className="h-12 w-12 rounded-2xl bg-ink-100 dark:bg-white/5 flex items-center justify-center mb-4 group-hover:text-primary-500 transition-colors">
                       <s.icon className="w-6 h-6" />
                    </div>
                    <p className="text-xl font-black">{s.val}</p>
                    <p className="text-[10px] text-ink-400 font-bold uppercase tracking-widest mt-1">{s.label}</p>
                 </div>
               ))}
            </div>
         </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 sm:py-28 bg-ink-100/50 dark:bg-ink-800/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-semibold text-primary-600 uppercase tracking-wide">Testimonials</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold italic">Loved by data teams worldwide</h2>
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
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} className="h-4 w-4 fill-warning-500 text-warning-500" />
                  ))}
                </div>
                <p className="text-ink-700 dark:text-ink-200 leading-relaxed italic">"{t.quote}"</p>
                <div className="mt-5 flex items-center gap-3">
                  {t.avatar ? (
                    <img src={t.avatar} alt={t.name} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full gradient-bg" />
                  )}
                  <div>
                    <p className="font-bold text-sm">{t.name}</p>
                    <p className="text-xs text-ink-500 dark:text-ink-400 font-medium">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 sm:py-32 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-20">
             <h2 className="text-4xl sm:text-6xl font-black tracking-tight mb-4 italic">Scale <span className="text-secondary-500">Fast.</span></h2>
             <p className="text-lg text-ink-500 font-medium">From individual research to global enterprise clusters.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3 max-w-6xl mx-auto">
            {PRICING_PLANS.map((p, i) => (
              <motion.div
                key={p.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className={cn(
                  'rounded-[40px] p-10 relative overflow-hidden transition-all duration-500 group',
                  p.highlight ? 'bg-primary-600 text-white shadow-glow-primary scale-105 z-10' : 'bg-white dark:bg-white/5 border border-ink-200 dark:border-ink-800 hover:border-primary-500/50',
                )}
              >
                {p.highlight && <div className="absolute top-0 right-0 p-8 opacity-20"><Zap className="w-32 h-32" /></div>}
                <h3 className="text-2xl font-black tracking-tight mb-2 italic">{p.name}</h3>
                <p className={cn("text-sm font-medium mb-8", p.highlight ? "text-primary-100" : "text-ink-500")}>{p.description}</p>
                <div className="flex items-baseline gap-2 mb-10">
                  {p.price === null ? (
                    <span className="text-5xl font-black tracking-tighter italic">Enterprise</span>
                  ) : (
                    <>
                      <span className="text-6xl font-black tracking-tighter italic">${p.price}</span>
                      <span className={cn("text-sm font-bold uppercase tracking-widest", p.highlight ? "text-primary-200" : "text-ink-400")}>/mo</span>
                    </>
                  )}
                </div>
                <Button
                  size="lg"
                  className={cn(
                    "w-full rounded-2xl font-black tracking-tight h-14",
                    p.highlight ? "bg-white text-primary-600 hover:bg-primary-50" : ""
                  )}
                  onClick={() => navigate('/register')}
                >
                  {p.cta}
                </Button>
                <div className={cn("my-10 h-[1px] w-full", p.highlight ? "bg-white/20" : "bg-ink-100 dark:bg-white/10")} />
                <ul className="space-y-4">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm font-bold tracking-tight">
                      <Check className={cn("h-5 w-5 shrink-0", p.highlight ? "text-primary-200" : "text-primary-500")} /> {f}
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
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold italic">Frequently asked questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((f, i) => (
              <div key={i} className="glass-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left"
                >
                  <span className="font-bold text-ink-900 dark:text-ink-50">{f.q}</span>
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

      {/* CTA - Cinematic Finish */}
      <section className="py-24 sm:py-32 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[60px] gradient-bg p-12 sm:p-24 text-center text-white shadow-2xl-strong">
            <div className="absolute inset-0 grid-pattern opacity-20" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[800px] w-[800px] bg-white/10 blur-[120px] rounded-full" />
            <div className="relative z-10">
              <h2 className="text-5xl sm:text-8xl font-black tracking-tighter leading-[0.9] italic mb-8 uppercase">Start the <br /><span className="text-primary-200 underline decoration-8">Future.</span></h2>
              <p className="mt-6 text-xl sm:text-2xl text-primary-100 max-w-2xl mx-auto font-medium">Join 8,500+ engineering teams accelerating intelligence.</p>
              <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto bg-white text-primary-700 hover:bg-ink-50 px-12 py-8 rounded-3xl text-xl font-black shadow-2xl h-20" onClick={() => navigate('/register')}>
                  Deploy your first model
                </Button>
                <button className="flex items-center gap-3 font-bold text-white/80 hover:text-white transition group">
                   Contact Sales <ArrowRight className="group-hover:translate-x-2 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
