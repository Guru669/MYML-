import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { cn } from '../../utils';

const typeColor: Record<string, string> = {
  success: 'bg-success-500',
  info: 'bg-primary-500',
  warning: 'bg-warning-500',
  error: 'bg-danger-500',
};

export function NotificationBell() {
  const { notifications, unreadCount, markAllRead, markRead, remove } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((p) => !p)}
        aria-label="Notifications"
        className="relative rounded-xl p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800 transition"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 glass rounded-2xl shadow-glass-dark overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-ink-200/50 dark:border-ink-700/50">
              <h3 className="font-bold text-ink-900 dark:text-ink-50">Notifications</h3>
              <button onClick={markAllRead} className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-ink-400">You're all caught up.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      'flex gap-3 px-4 py-3 border-b border-ink-100 dark:border-ink-800 last:border-0 hover:bg-ink-50 dark:hover:bg-ink-800/60 transition group',
                      !n.read && 'bg-primary-50/50 dark:bg-primary-500/5',
                    )}
                  >
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', typeColor[n.type])} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink-900 dark:text-ink-50">{n.title}</p>
                      <p className="text-xs text-ink-500 dark:text-ink-400 truncate">{n.message}</p>
                      <p className="text-[11px] text-ink-400 mt-0.5">{n.time}</p>
                    </div>
                    <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition">
                      {!n.read && (
                        <button onClick={() => markRead(n.id)} aria-label="Mark read" className="text-ink-400 hover:text-success-500">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button onClick={() => remove(n.id)} aria-label="Dismiss" className="text-ink-400 hover:text-danger-500">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
