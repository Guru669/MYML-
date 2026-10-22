import { useNavigate } from 'react-router-dom';
import {
  Menu, PanelLeftClose, PanelLeft, Plus, Search, Command, Settings,
} from 'lucide-react';
import { ThemeSwitcher, NotificationBell, ProfileMenu } from '../ui';
import { Button } from '../ui';

interface NavbarProps {
  onToggleSidebar: () => void;
  onToggleMobile: () => void;
  collapsed: boolean;
  onOpenPalette: () => void;
}

export function Navbar({ onToggleSidebar, onToggleMobile, collapsed, onOpenPalette }: NavbarProps) {
  const navigate = useNavigate();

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
          <ThemeSwitcher />
          <NotificationBell />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
