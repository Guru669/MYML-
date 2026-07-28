import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Play, Square, RotateCcw, Terminal, Code2, Plus, Trash2, Copy, ChevronRight,
  ArrowUp, ArrowDown, Download, Clock, Variable, History, Keyboard, X,
} from 'lucide-react';
import { PageHeader, Card, Button, Badge } from '../../components/ui';
import { cn } from '../../utils';

interface Cell {
  id: string;
  code: string;
  output: string[];
  running: boolean;
  duration: number | null;
}

interface VarInfo {
  name: string;
  type: string;
  value: string;
  size?: string;
}

interface HistoryEntry {
  id: string;
  cellId: string;
  code: string;
  timestamp: string;
  duration: number;
  success: boolean;
}

const STARTER_CODE = `# MyML Studio — Python Lab
# A simulated interactive Python environment

import numpy as np
import pandas as pd

# Create a sample dataset
data = pd.DataFrame({
    'age': [25, 32, 47, 29, 58],
    'income': [45000, 72000, 95000, 38000, 120000]
})

print("Dataset shape:", data.shape)
print(data.describe())

# Simple model accuracy
accuracy = 0.942
print(f"Model accuracy: {accuracy:.2%}")
`;

const SAMPLE_OUTPUT = [
  'Dataset shape: (5, 2)',
  '              age        income',
  'count    5.000000      5.000000',
  'mean    38.200000   74000.000000',
  'std     13.711313   32726.579418',
  'min     25.000000   38000.000000',
  '25%     29.000000   45000.000000',
  '50%     32.000000   72000.000000',
  '75%     47.000000   95000.000000',
  'max     58.000000  120000.000000',
  'Model accuracy: 94.20%',
];

const SNIPPETS = [
  { label: 'Load CSV', code: "df = pd.read_csv('dataset.csv')\ndf.head()" },
  { label: 'Train/Test Split', code: 'from sklearn.model_selection import train_test_split\nX_train, X_test = train_test_split(X, test_size=0.2)' },
  { label: 'Train Model', code: 'from sklearn.ensemble import RandomForestClassifier\nmodel = RandomForestClassifier()\nmodel.fit(X_train, y_train)' },
  { label: 'Evaluate', code: 'from sklearn.metrics import accuracy_score\npreds = model.predict(X_test)\nprint("Accuracy:", accuracy_score(y_test, preds))' },
  { label: 'Plot', code: 'import matplotlib.pyplot as plt\nplt.hist(df["age"])\nplt.show()' },
];

const SHORTCUTS = [
  { keys: 'Shift + Enter', action: 'Run current cell' },
  { keys: 'Ctrl + Enter', action: 'Add new cell below' },
  { keys: 'Alt + ↑', action: 'Move cell up' },
  { keys: 'Alt + ↓', action: 'Move cell down' },
  { keys: 'Ctrl + S', action: 'Export notebook' },
];

let cellId = 0;
const newCell = (code = ''): Cell => ({ id: `cell-${++cellId}`, code, output: [], running: false, duration: null });

const detectVars = (code: string): VarInfo[] => {
  const vars: VarInfo[] = [];
  const dfMatch = code.match(/(\w+)\s*=\s*pd\.read_csv/);
  if (dfMatch) vars.push({ name: dfMatch[1], type: 'DataFrame', value: '<CSV>', size: '(?, ?)' });
  const dataMatch = code.match(/(\w+)\s*=\s*pd\.DataFrame/);
  if (dataMatch) vars.push({ name: dataMatch[1], type: 'DataFrame', value: '<object>', size: '(5, 2)' });
  const accMatch = code.match(/(\w+)\s*=\s*([\d.]+)/);
  if (accMatch && !['np', 'pd', 'plt'].includes(accMatch[1])) {
    vars.push({ name: accMatch[1], type: 'float', value: accMatch[2] });
  }
  if (code.includes('import numpy')) vars.push({ name: 'np', type: 'module', value: 'numpy' });
  if (code.includes('import pandas')) vars.push({ name: 'pd', type: 'module', value: 'pandas' });
  if (code.includes('import matplotlib')) vars.push({ name: 'plt', type: 'module', value: 'matplotlib.pyplot' });
  if (code.includes('RandomForestClassifier')) vars.push({ name: 'model', type: 'RandomForestClassifier', value: '<estimator>' });
  return vars;
};

export default function PythonLabPage() {
  const [cells, setCells] = useState<Cell[]>([{ id: 'cell-0', code: STARTER_CODE, output: [], running: false, duration: null }]);
  const [kernelStatus, setKernelStatus] = useState<'idle' | 'busy'>('idle');
  const [activeCell, setActiveCell] = useState('cell-0');
  const [variables, setVariables] = useState<VarInfo[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const consoleRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [cells]);

  const runCell = useCallback((id: string) => {
    setCells((prev) => prev.map((c) => (c.id === id ? { ...c, running: true, output: [] } : c)));
    setKernelStatus('busy');
    const cell = cells.find((c) => c.id === id);
    const code = cell?.code || '';
    const startTime = Date.now();

    setTimeout(() => {
      let output: string[] = [];
      let success = true;
      if (code.trim().startsWith('#') && code.includes('numpy')) {
        output = SAMPLE_OUTPUT;
      } else if (code.includes('print(')) {
        const matches = [...code.matchAll(/print\(([^)]*)\)/g)];
        output = matches.map((m) => {
          let val = m[1].trim().replace(/['"]/g, '');
          if (val.includes('accuracy')) {
            const num = code.match(/accuracy\s*=\s*([\d.]+)/);
            if (num) return `Model accuracy: ${(Number(num[1]) * 100).toFixed(2)}%`;
          }
          if (val.includes('shape')) return 'Dataset shape: (5, 2)';
          return val || 'None';
        });
      } else if (code.trim() === '') {
        output = [''];
      } else if (code.includes('import') && !code.includes('print')) {
        output = ['[Imported successfully]'];
      } else {
        output = ['[Executed successfully — no output]'];
      }
      const duration = (Date.now() - startTime) / 1000;
      setCells((prev) => prev.map((c) => (c.id === id ? { ...c, running: false, output, duration } : c)));
      setKernelStatus('idle');
      setVariables((prev) => {
        const newVars = detectVars(code);
        const existing = prev.filter((v) => !newVars.some((nv) => nv.name === v.name));
        return [...existing, ...newVars];
      });
      setHistory((prev) => [
        { id: `h-${Date.now()}`, cellId: id, code: code.slice(0, 80), timestamp: new Date().toLocaleTimeString(), duration, success },
        ...prev,
      ].slice(0, 20));
    }, 700);
  }, [cells]);

  const runAll = () => {
    toast.success('Running all cells…');
    cells.forEach((c, i) => setTimeout(() => runCell(c.id), i * 900));
  };

  const addCellAfter = (id: string) => {
    const c = newCell();
    setCells((p) => {
      const idx = p.findIndex((x) => x.id === id);
      const copy = [...p];
      copy.splice(idx + 1, 0, c);
      return copy;
    });
    setActiveCell(c.id);
    setTimeout(() => cellRefs.current[c.id]?.focus(), 100);
  };

  const addCell = () => {
    const c = newCell();
    setCells((p) => [...p, c]);
    setActiveCell(c.id);
    setTimeout(() => cellRefs.current[c.id]?.focus(), 100);
  };

  const deleteCell = (id: string) => {
    setCells((p) => (p.length > 1 ? p.filter((c) => c.id !== id) : p));
  };

  const moveCell = (id: string, dir: 'up' | 'down') => {
    setCells((p) => {
      const idx = p.findIndex((c) => c.id === id);
      if (idx < 0) return p;
      const newIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= p.length) return p;
      const copy = [...p];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
  };

  const updateCode = (id: string, code: string) =>
    setCells((p) => p.map((c) => (c.id === id ? { ...c, code } : c)));

  const resetKernel = () => {
    setCells((p) => p.map((c) => ({ ...c, output: [], duration: null })));
    setKernelStatus('idle');
    setVariables([]);
    setHistory([]);
    toast('Kernel reset');
  };

  const exportNotebook = () => {
    const notebook = {
      cells: cells.map((c) => ({
        cell_type: 'code',
        source: c.code.split('\n').map((l) => l + '\n'),
        outputs: c.output.map((o) => ({ output_type: 'stream', text: [o] })),
        execution_count: null,
      })),
      metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } },
      nbformat: 4,
      nbformat_minor: 5,
    };
    const blob = new Blob([JSON.stringify(notebook, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'python-lab-notebook.ipynb';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Notebook exported');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const active = cellRefs.current[activeCell];
      if (!active || document.activeElement !== active) return;
      if (e.shiftKey && e.key === 'Enter') { e.preventDefault(); runCell(activeCell); }
      else if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); addCellAfter(activeCell); }
      else if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); moveCell(activeCell, 'up'); }
      else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); moveCell(activeCell, 'down'); }
    };
    const globalHandler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); exportNotebook(); }
    };
    window.addEventListener('keydown', handler);
    window.addEventListener('keydown', globalHandler);
    return () => { window.removeEventListener('keydown', handler); window.removeEventListener('keydown', globalHandler); };
  }, [activeCell, runCell]);

  const LineNumbers = ({ code }: { code: string }) => {
    const lines = code.split('\n').length;
    return (
      <div className="select-none text-right pr-3 py-4 pl-4 text-ink-600 dark:text-ink-500 font-mono text-sm leading-relaxed bg-ink-800/50 dark:bg-ink-900/50 border-r border-ink-700/50">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title="Python Lab"
        description="An interactive Python environment for data exploration and experimentation."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Python Lab' }]}
        actions={
          <>
            <Button variant="ghost" leftIcon={<Keyboard className="h-4 w-4" />} onClick={() => setShowShortcuts(true)}>Shortcuts</Button>
            <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={exportNotebook}>Export</Button>
            <Button variant="outline" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={resetKernel}>Reset</Button>
            <Button leftIcon={<Play className="h-4 w-4" />} onClick={runAll}>Run all</Button>
          </>
        }
      />

      {/* Kernel status bar */}
      <Card className="mb-4 !p-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className={cn('h-2.5 w-2.5 rounded-full', kernelStatus === 'busy' ? 'bg-warning-500 animate-pulse' : 'bg-success-500')} />
              <span className="text-sm font-medium text-ink-700 dark:text-ink-200">Kernel: Python 3.11</span>
            </div>
            <Badge variant="neutral">{cells.length} cells</Badge>
            <Badge variant={kernelStatus === 'busy' ? 'warning' : 'success'} dot>{kernelStatus === 'busy' ? 'Busy' : 'Idle'}</Badge>
            <Badge variant="primary">{variables.length} vars</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-400">Environment:</span>
            <Badge variant="primary">numpy</Badge>
            <Badge variant="secondary">pandas</Badge>
            <Badge variant="accent">scikit-learn</Badge>
            <Badge variant="neutral">matplotlib</Badge>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Left sidebar: Snippets + Inspector + History */}
        <div className="lg:col-span-1 space-y-4">
          {/* Snippets */}
          <Card className="h-fit">
            <div className="flex items-center gap-2 mb-4">
              <Code2 className="h-5 w-5 text-primary-600" />
              <h3 className="font-bold text-ink-900 dark:text-ink-50">Snippets</h3>
            </div>
            <div className="space-y-2">
              {SNIPPETS.map((s) => (
                <button
                  key={s.label}
                  onClick={() => {
                    const c = newCell(s.code);
                    setCells((p) => [...p, c]);
                    setActiveCell(c.id);
                    toast.success(`Added: ${s.label}`);
                  }}
                  className="w-full text-left rounded-xl border border-ink-200 dark:border-ink-700 p-3 hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition group"
                >
                  <div className="flex items-center gap-2">
                    <Plus className="h-3.5 w-3.5 text-ink-400 group-hover:text-primary-600" />
                    <span className="text-sm font-medium text-ink-700 dark:text-ink-200">{s.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-400 font-mono truncate">{s.code.split('\n')[0]}</p>
                </button>
              ))}
            </div>
          </Card>

          {/* Variable Inspector */}
          <Card className="h-fit">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Variable className="h-5 w-5 text-secondary-600" />
                <h3 className="font-bold text-ink-900 dark:text-ink-50">Variables</h3>
              </div>
              <button onClick={() => setShowInspector((v) => !v)} className="text-xs text-ink-400 hover:text-ink-600">
                {showInspector ? 'Hide' : 'Show'}
              </button>
            </div>
            {showInspector && (
              variables.length === 0 ? (
                <p className="text-xs text-ink-400 py-4 text-center">No variables defined yet. Run a cell to populate.</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {variables.map((v) => (
                    <div key={v.name} className="flex items-center justify-between rounded-lg bg-ink-50 dark:bg-ink-800/60 px-3 py-2">
                      <div className="min-w-0">
                        <span className="text-sm font-mono font-medium text-primary-600 dark:text-primary-400">{v.name}</span>
                        <span className="ml-2 text-xs text-ink-400">{v.type}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono text-ink-500 dark:text-ink-300">{v.value}</span>
                        {v.size && <span className="ml-2 text-xs text-ink-400">{v.size}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </Card>

          {/* Execution History */}
          <Card className="h-fit">
            <div className="flex items-center gap-2 mb-4">
              <History className="h-5 w-5 text-accent-600" />
              <h3 className="font-bold text-ink-900 dark:text-ink-50">History</h3>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-ink-400 py-4 text-center">No executions yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {history.map((h) => (
                  <div key={h.id} className="rounded-lg border border-ink-100 dark:border-ink-800 p-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className={cn('h-1.5 w-1.5 rounded-full', h.success ? 'bg-success-500' : 'bg-danger-500')} />
                      <span className="text-xs text-ink-400 font-mono">{h.timestamp}</span>
                    </div>
                    <p className="text-xs font-mono text-ink-600 dark:text-ink-300 truncate">{h.code || '[empty]'}</p>
                    <p className="text-xs text-ink-400 mt-0.5">{h.duration.toFixed(2)}s</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Notebook cells */}
        <div className="lg:col-span-3 space-y-4">
          <AnimatePresence>
            {cells.map((cell, idx) => (
              <motion.div
                key={cell.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                layout
              >
                <Card className={cn('!p-0 overflow-hidden', activeCell === cell.id && 'ring-2 ring-primary-500')}>
                  {/* Cell header */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-ink-100 dark:border-ink-800 bg-ink-50/50 dark:bg-ink-800/40">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-ink-200 dark:bg-ink-700 text-xs font-bold text-ink-600 dark:text-ink-300">
                        {idx + 1}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-ink-400" />
                      <span className="text-xs font-mono text-ink-400">In [{idx + 1}]:</span>
                      {cell.duration !== null && (
                        <span className="text-xs text-ink-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {cell.duration.toFixed(2)}s
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => moveCell(cell.id, 'up')} disabled={idx === 0} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-ink-600 transition disabled:opacity-30" aria-label="Move up">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => moveCell(cell.id, 'down')} disabled={idx === cells.length - 1} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-ink-600 transition disabled:opacity-30" aria-label="Move down">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => runCell(cell.id)} disabled={cell.running} className="rounded-lg p-1.5 text-ink-400 hover:bg-success-100 dark:hover:bg-success-500/20 hover:text-success-600 transition disabled:opacity-50" aria-label="Run cell">
                        {cell.running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                      <button onClick={() => { navigator.clipboard?.writeText(cell.code); toast.success('Copied'); }} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-ink-600 transition" aria-label="Copy">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => deleteCell(cell.id)} className="rounded-lg p-1.5 text-ink-400 hover:bg-danger-100 dark:hover:bg-danger-500/20 hover:text-danger-600 transition" aria-label="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Code editor with line numbers */}
                  <div className="flex">
                    <LineNumbers code={cell.code} />
                    <textarea
                      ref={(el) => { cellRefs.current[cell.id] = el; }}
                      value={cell.code}
                      onChange={(e) => updateCode(cell.id, e.target.value)}
                      onFocus={() => setActiveCell(cell.id)}
                      spellCheck={false}
                      rows={Math.max(4, cell.code.split('\n').length)}
                      className="flex-1 bg-ink-900 dark:bg-ink-950 text-ink-100 font-mono text-sm p-4 leading-relaxed resize-y focus:outline-none placeholder:text-ink-600"
                      placeholder="# Write Python code here…"
                      style={{ tabSize: 4 }}
                    />
                  </div>

                  {/* Output */}
                  {(cell.output.length > 0 || cell.running) && (
                    <div className="border-t border-ink-100 dark:border-ink-800 bg-ink-50 dark:bg-ink-900/60">
                      <div className="px-4 py-2 flex items-center gap-2 border-b border-ink-100 dark:border-ink-800">
                        <Terminal className="h-3.5 w-3.5 text-ink-400" />
                        <span className="text-xs font-mono text-ink-400">Out [{idx + 1}]:</span>
                      </div>
                      <div ref={cell.running && idx === cells.length - 1 ? consoleRef : undefined} className="p-4 font-mono text-xs space-y-0.5 min-h-[40px]">
                        {cell.running && (
                          <p className="text-warning-500 flex items-center gap-1.5">
                            <span className="inline-block h-3 w-3 rounded-full border-2 border-warning-500 border-t-transparent animate-spin" />
                            executing…
                          </p>
                        )}
                        {cell.output.map((line, i) => (
                          <p key={i} className={cn('text-ink-600 dark:text-ink-300 whitespace-pre', line.includes('Error') && 'text-danger-500')}>
                            {line || '\u00A0'}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>

          <button
            onClick={addCell}
            className="w-full rounded-2xl border-2 border-dashed border-ink-200 dark:border-ink-700 p-4 text-ink-400 hover:border-primary-500 hover:text-primary-600 hover:bg-primary-50/50 dark:hover:bg-primary-500/5 transition flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" /> Add cell
          </button>
        </div>
      </div>

      {/* Shortcuts modal */}
      <AnimatePresence>
        {showShortcuts && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 backdrop-blur-sm p-4"
            onClick={() => setShowShortcuts(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-ink-900 shadow-2xl border border-ink-200 dark:border-ink-800 p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Keyboard className="h-5 w-5 text-primary-600" />
                  <h3 className="font-bold text-ink-900 dark:text-ink-50">Keyboard Shortcuts</h3>
                </div>
                <button onClick={() => setShowShortcuts(false)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2">
                {SHORTCUTS.map((s) => (
                  <div key={s.keys} className="flex items-center justify-between rounded-lg px-3 py-2.5 bg-ink-50 dark:bg-ink-800/60">
                    <span className="text-sm text-ink-600 dark:text-ink-300">{s.action}</span>
                    <kbd className="rounded-md bg-ink-200 dark:bg-ink-700 px-2.5 py-1 text-xs font-mono font-medium text-ink-700 dark:text-ink-200">{s.keys}</kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
