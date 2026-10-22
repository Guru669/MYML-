import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, CornerDownLeft, Command,
} from 'lucide-react';
import { NAV_ITEMS } from '../../constants';
import * as Icons from 'lucide-react';
import { cn } from '../../utils';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  group: string;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<CommandItem[]>(() => {
    const navCommands: CommandItem[] = NAV_ITEMS.map((item) => {
      const icon = (Icons as any)[item.icon] || Icons.Circle;
      return {
        id: `nav-${item.path}`,
        label: item.label,
        hint: item.path,
        icon,
        action: () => { navigate(item.path); onClose(); },
        group: 'Navigation',
      };
    });

    const actionCommands: CommandItem[] = [
      { id: 'act-upload', label: 'Upload dataset', hint: 'Datasets', icon: Icons.Upload, action: () => { navigate('/app/datasets'); onClose(); }, group: 'Actions' },
      { id: 'act-train', label: 'Start training', hint: 'Training', icon: Icons.BrainCircuit, action: () => { navigate('/app/training'); onClose(); }, group: 'Actions' },
      { id: 'act-automl', label: 'Run AutoML', hint: 'AutoML', icon: Icons.Sparkles, action: () => { navigate('/app/automl'); onClose(); }, group: 'Actions' },
      { id: 'act-predict', label: 'Make prediction', hint: 'Prediction', icon: Icons.Lightbulb, action: () => { navigate('/app/prediction'); onClose(); }, group: 'Actions' },
      { id: 'act-report', label: 'Generate report', hint: 'Reports', icon: Icons.FileText, action: () => { navigate('/app/reports'); onClose(); }, group: 'Actions' },
      { id: 'act-recommend', label: 'Get model recommendations', hint: 'Recommendations', icon: Icons.Sparkles, action: () => { navigate('/app/recommendations'); onClose(); }, group: 'Actions' },
      { id: 'act-settings', label: 'Open settings', hint: 'Settings', icon: Icons.Settings, action: () => { navigate('/app/settings'); onClose(); }, group: 'Actions' },
    ];

    return [...navCommands, ...actionCommands];
  }, [navigate, onClose]);

  const filtered = useMemo(() => {
    if (!query) return commands;
    const q = query.toLowerCase();
    return commands.filter((c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
  }, [commands, query]);

  const grouped = useMemo(() => {
    const map: Record<string, CommandItem[]> = {};
    filtered.forEach((c) => {
      if (!map[c.group]) map[c.group] = [];
      map[c.group].push(c);
    });
    return map;
  }, [filtered]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => { setSelected(0); }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected((p) => Math.min(p + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelected((p) => Math.max(p - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); filtered[selected]?.action(); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };

  let flatIndex = -1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4 bg-ink-950/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: -10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-ink-900 shadow-2xl border border-ink-200 dark:border-ink-800 overflow-hidden"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 border-b border-ink-100 dark:border-ink-800">
              <Search className="h-5 w-5 text-ink-400 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a command or search…"
                className="flex-1 bg-transparent py-4 text-sm text-ink-900 dark:text-ink-50 placeholder:text-ink-400 focus:outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md bg-ink-100 dark:bg-ink-800 px-1.5 py-0.5 text-xs font-mono text-ink-400">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center">
                  <Search className="h-8 w-8 text-ink-300 mx-auto mb-2" />
                  <p className="text-sm text-ink-400">No results for "{query}"</p>
                </div>
              ) : (
                Object.entries(grouped).map(([group, items]) => (
                  <div key={group} className="mb-2">
                    <p className="px-3 py-1.5 text-xs font-semibold text-ink-400 uppercase tracking-wide">{group}</p>
                    {items.map((cmd) => {
                      flatIndex++;
                      const idx = flatIndex;
                      return (
                        <button
                          key={cmd.id}
                          onClick={cmd.action}
                          onMouseEnter={() => setSelected(idx)}
                          className={cn(
                            'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
                            selected === idx ? 'bg-primary-50 dark:bg-primary-500/10' : 'hover:bg-ink-50 dark:hover:bg-ink-800/60',
                          )}
                        >
                          <cmd.icon className={cn('h-4 w-4 shrink-0', selected === idx ? 'text-primary-600' : 'text-ink-400')} />
                          <span className={cn('flex-1 text-sm font-medium', selected === idx ? 'text-primary-600 dark:text-primary-300' : 'text-ink-700 dark:text-ink-200')}>
                            {cmd.label}
                          </span>
                          <span className="text-xs text-ink-400">{cmd.hint}</span>
                          {selected === idx && <CornerDownLeft className="h-3.5 w-3.5 text-primary-500" />}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-ink-100 dark:border-ink-800 bg-ink-50/50 dark:bg-ink-800/40">
              <div className="flex items-center gap-3 text-xs text-ink-400">
                <span className="flex items-center gap-1"><kbd className="rounded bg-ink-200 dark:bg-ink-700 px-1 py-0.5 font-mono">↑↓</kbd> navigate</span>
                <span className="flex items-center gap-1"><kbd className="rounded bg-ink-200 dark:bg-ink-700 px-1 py-0.5 font-mono">↵</kbd> select</span>
                <span className="flex items-center gap-1"><kbd className="rounded bg-ink-200 dark:bg-ink-700 px-1 py-0.5 font-mono">ESC</kbd> close</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-ink-400">
                <Command className="h-3 w-3" /> + K
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
