import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, PanelLeftClose, PanelLeft, Plus, Search, Command, Settings,
  HelpCircle, ChevronDown, Check, type LucideIcon,
} from 'lucide-react';
import { ThemeSwitcher, NotificationBell, ProfileMenu } from '../ui';
import { Button } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils';

interface NavbarProps {
  onToggleSidebar: () => void;
  onToggleMobile: () => void;
  collapsed: boolean;
  onOpenPalette: () => void;
}

const WORKSPACES = [
  { id: 'northwind', name: 'Northwind', plan: 'Pro' },
  { id: 'personal', name: 'Personal', plan: 'Starter' },
  { id: 'lumen', name: 'Lumen Health', plan: 'Enterprise' },
];

export function Navbar({ onToggleSidebar, onToggleMobile, collapsed, onOpenPalette }: NavbarProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState(WORKSPACES[0]);
  const [wsOpen, setWsOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) setWsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="sticky top-0 z-20 h-16 glass border-b border-ink-200/50 dark:border-ink-700/50">
      <div className="flex h-full items-center gap-3 px-4 sm:px-6">
        <button
          onClick={onToggleMobile}
          className="lg:hidden rounded-xl p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <button
          onClick={onToggleSidebar}
          className="hidden lg:inline-flex rounded-xl p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800"
          aria-label="Collapse sidebar"
        >
          {collapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>

        {/* Workspace switcher */}
        <div ref={wsRef} className="relative hidden sm:block">
          <button
            onClick={() => setWsOpen((p) => !p)}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink-700 dark:text-ink-200 hover:bg-ink-100 dark:hover:bg-ink-800 transition"
          >
            <div className="h-6 w-6 rounded-lg gradient-bg flex items-center justify-center text-white text-xs font-bold">
              {workspace.name[0]}
            </div>
            <span className="hidden md:inline">{workspace.name}</span>
            <ChevronDown className={cn('h-3.5 w-3.5 text-ink-400 transition', wsOpen && 'rotate-180')} />
          </button>
          <AnimatePresence>
            {wsOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute top-full left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-ink-900 shadow-xl border border-ink-200 dark:border-ink-800 p-2 z-30"
              >
                <p className="px-3 py-1.5 text-xs font-semibold text-ink-400 uppercase tracking-wide">Workspaces</p>
                {WORKSPACES.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => { setWorkspace(ws); setWsOpen(false); }}
                    className={cn(
                      'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
                      workspace.id === ws.id ? 'bg-primary-50 dark:bg-primary-500/10' : 'hover:bg-ink-50 dark:hover:bg-ink-800/60',
                    )}
                  >
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center text-sm font-bold text-primary-600">
                      {ws.name[0]}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{ws.name}</p>
                      <p className="text-xs text-ink-400">{ws.plan}</p>
                    </div>
                    {workspace.id === ws.id && <Check className="h-4 w-4 text-primary-600" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Command palette trigger (replaces static search) */}
        <button
          onClick={onOpenPalette}
          className="hidden md:flex items-center gap-2 rounded-xl border border-ink-200 dark:border-ink-700 bg-white/50 dark:bg-ink-900/40 px-3 py-2 text-sm text-ink-400 hover:border-primary-400 hover:text-ink-600 dark:hover:text-ink-200 transition flex-1 max-w-md"
        >
          <Search className="h-4 w-4" />
          <span>Search or run a command…</span>
          <kbd className="ml-auto flex items-center gap-0.5 rounded-md bg-ink-100 dark:bg-ink-800 px-1.5 py-0.5 text-xs font-mono">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </button>

        <div className="flex items-center gap-1 sm:gap-2 ml-auto">
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/app/training')} className="hidden sm:inline-flex">
            New Project
          </Button>
          <button
            onClick={onOpenPalette}
            className="md:hidden rounded-xl p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800 transition"
            aria-label="Search"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            onClick={() => navigate('/app/settings')}
            className="hidden sm:inline-flex rounded-xl p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800 transition"
            aria-label="Settings"
          >
            <Settings className="h-5 w-5" />
          </button>
          <button
            onClick={() => window.open('https://bolt.help', '_blank')}
            className="hidden sm:inline-flex rounded-xl p-2 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800 transition"
            aria-label="Help"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
          <ThemeSwitcher />
          <NotificationBell />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
