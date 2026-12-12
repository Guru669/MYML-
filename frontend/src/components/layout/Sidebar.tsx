import { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import * as Icons from 'lucide-react';
import { Search, Star, Clock, X } from























































'lucide-react';
import { APP_NAME, NAV_ITEMS } from '../../constants';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onClose: () => void;
}

const FAVORITES_KEY = 'mystudio-favorites';
const RECENT_KEY = 'mystudio-recent';

export function Sidebar({ collapsed, mobileOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setFavorites(JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]'));
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'));
    } catch { /* noop */ }
  }, []);

  useEffect(() => {
    const path = location.pathname;
    setRecent((prev) => {
      const next = [path, ...prev.filter((p) => p !== path)].slice(0, 4);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, [location.pathname]);

  const toggleFav = (path: string) => {
    setFavorites((prev) => {
      const next = prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const navItems = NAV_ITEMS.filter((i) => !i.adminOnly || user?.role === 'Admin');
  const filtered = search
    ? navItems.filter((i) => i.label.toLowerCase().includes(search.toLowerCase()))
    : navItems;

  const favItems = navItems.filter((i) => favorites.includes(i.path));
  const recentItems = navItems.filter((i) => recent.includes(i.path));

  const content = (
    <div className="flex h-full flex-col">
      <div className={cn('flex items-center gap-3 px-5 h-16 border-b border-ink-200/60 dark:border-ink-700/60', collapsed && 'justify-center px-0')}>
        <div className="h-9 w-9 shrink-0 rounded-xl gradient-bg flex items-center justify-center shadow-glow">
          <Icons.Cpu className="h-5 w-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden flex-1">
            <p className="font-bold text-ink-900 dark:text-ink-50 leading-tight">{APP_NAME}</p>
            <p className="text-[11px] text-ink-400 leading-tight">ML Platform</p>
          </div>
        )}
        {mobileOpen && !collapsed && (
          <button onClick={onClose} className="lg:hidden rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Search */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-400" />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu…"
              className="w-full rounded-xl border border-ink-200 dark:border-ink-700 bg-ink-50 dark:bg-ink-800/60 pl-9 pr-3 py-2 text-xs text-ink-900 dark:text-ink-50 placeholder:text-ink-400 focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
        {/* Favorites */}
        {!collapsed && !search && favItems.length > 0 && (
          <div className="mb-2">
            <p className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold text-ink-400 uppercase tracking-wide">
              <Star className="h-3 w-3" /> Favorites
            </p>
            {favItems.map((item) => (
              <NavItem key={`fav-${item.label}-${item.path}`} item={item} collapsed={collapsed} onClose={onClose} isFav onToggleFav={() => toggleFav(item.path)} />
            ))}
          </div>
        )}

        {/* Recent */}
        {!collapsed && !search && recentItems.length > 0 && (
          <div className="mb-2">
            <p className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold text-ink-400 uppercase tracking-wide">
              <Clock className="h-3 w-3" /> Recent
            </p>
            {recentItems.map((item) => (
              <NavItem key={`recent-${item.label}-${item.path}`} item={item} collapsed={collapsed} onClose={onClose} isFav={favorites.includes(item.path)} onToggleFav={() => toggleFav(item.path)} />
            ))}
          </div>
        )}

        {/* All nav items */}
        {(!collapsed || search) && !search && <p className="px-3 py-1.5 text-[10px] font-semibold text-ink-400 uppercase tracking-wide">Menu</p>}
        {filtered.map((item) => (
          <NavItem
            key={`menu-${item.label}-${item.path}`}
            item={item}
            collapsed={collapsed}
            onClose={onClose}
            isFav={favorites.includes(item.path)}
            onToggleFav={() => toggleFav(item.path)}
          />
        ))}

        {search && filtered.length === 0 && (
          <p className="px-3 py-4 text-xs text-ink-400 text-center">No results found</p>
        )}
      </nav>

      {!collapsed && !search && (
        <div className="m-3 rounded-2xl gradient-bg p-4 text-white relative overflow-hidden">
          <div className="absolute inset-0 grid-pattern opacity-20" />
          <div className="relative">
            <p className="text-sm font-bold">Upgrade to Pro</p>
            <p className="text-xs text-white/80 mt-1">Unlock AutoML, unlimited datasets & priority support.</p>
            <button className="mt-3 w-full rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur px-3 py-1.5 text-xs font-semibold transition">
              Upgrade now
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:flex fixed inset-y-0 left-0 z-30 glass border-r border-ink-200/50 dark:border-ink-700/50 transition-all duration-300',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        {content}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-ink-900/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 left-0 z-50 w-64 glass border-r border-ink-200/50 dark:border-ink-700/50 lg:hidden"
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function NavItem({ item, collapsed, onClose, isFav, onToggleFav }: {
  item: typeof NAV_ITEMS[number];
  collapsed: boolean;
  onClose: () => void;
  isFav: boolean;
  onToggleFav: () => void;
}) {
  const location = useLocation();
  const Icon = (Icons as any)[item.icon] || Icons.Circle;
  const active = location.pathname === item.path || location.pathname.startsWith(item.path + '/');

  return (
    <div className="group relative">
      <NavLink
        to={item.path}
        onClick={onClose}
        className={cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
          active
            ? 'text-primary-600 dark:text-primary-300'
            : 'text-ink-500 dark:text-ink-400 hover:text-ink-900 dark:hover:text-ink-100 hover:bg-ink-100 dark:hover:bg-ink-800',
          collapsed && 'justify-center',
        )}
        title={collapsed ? item.label : undefined}
      >
        {active && (
          <motion.span
            layoutId="sidebar-active"
            className="absolute inset-0 rounded-xl bg-primary-50 dark:bg-primary-500/10 border border-primary-200 dark:border-primary-500/20"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
        <Icon className="relative h-5 w-5 shrink-0" />
        {!collapsed && <span className="relative flex-1">{item.label}</span>}
      </NavLink>
      {!collapsed && (
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleFav(); }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 opacity-0 group-hover:opacity-100 transition"
          aria-label="Toggle favorite"
        >
          <Star className={cn('h-3 w-3', isFav ? 'fill-warning-400 text-warning-400' : 'text-ink-400 hover:text-warning-400')} />
        </button>
      )}
    </div>
  );
}
