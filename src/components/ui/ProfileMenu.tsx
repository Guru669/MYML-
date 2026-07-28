import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils';

export function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!user) return null;

  const initials = user.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-ink-100 dark:hover:bg-ink-800 transition"
      >
        {user.avatar ? (
          <img src={user.avatar} alt={user.name} className="h-8 w-8 rounded-lg object-cover" />
        ) : (
          <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 text-white text-xs font-bold flex items-center justify-center">
            {initials}
          </span>
        )}
        <span className="hidden sm:block text-sm font-medium text-ink-700 dark:text-ink-200 max-w-[120px] truncate">
          {user.name}
        </span>
        <ChevronDown className={cn('h-4 w-4 text-ink-400 transition', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-60 glass rounded-2xl shadow-glass-dark overflow-hidden z-50"
          >
            <div className="px-4 py-3 border-b border-ink-200/50 dark:border-ink-700/50">
              <p className="font-semibold text-ink-900 dark:text-ink-50 truncate">{user.name}</p>
              <p className="text-xs text-ink-500 dark:text-ink-400 truncate">{user.email}</p>
              <span className="mt-1 inline-block rounded-full bg-primary-100 dark:bg-primary-500/20 px-2 py-0.5 text-[11px] font-semibold text-primary-700 dark:text-primary-300">
                {user.role}
              </span>
            </div>
            <div className="py-1">
              <button onClick={() => { setOpen(false); navigate('/app/profile'); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-ink-700 dark:text-ink-200 hover:bg-ink-100 dark:hover:bg-ink-800 transition">
                <User className="h-4 w-4" /> Profile
              </button>
              <button onClick={() => { setOpen(false); navigate('/app/settings'); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-ink-700 dark:text-ink-200 hover:bg-ink-100 dark:hover:bg-ink-800 transition">
                <Settings className="h-4 w-4" /> Settings
              </button>
              <button onClick={() => { logout(); navigate('/login'); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-500/10 transition">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
