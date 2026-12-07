import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { type ColumnDef } from '@tanstack/react-table';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Boxes, Download, Trash2, Rocket, Archive, GitBranch, Eye, Star, Grid3x3, List,
  X, GitCompare, BrainCircuit, Loader2, Search, Filter, Activity
} from 'lucide-react';
import { PageHeader, Card, Button, Badge, DataTable, Modal, Input } from '../../components/ui';
import api from '../../services/api';
import { formatDate, cn, exportToJSON } from '../../utils';

interface Model {
  _id: string;
  name: string;
  algorithm: string;
  version: number;
  status: 'deployed' | 'trained' | 'archived';
  metrics: {
    accuracy?: number;
    f1_score?: number;
    precision?: number;
    recall?: number;
  };
  trainingTime?: number;
  createdAt: string;
  datasetName?: string;
}

const statusVariant: Record<string, any> = { deployed: 'success', trained: 'primary', archived: 'neutral' };

export default function ModelsPage() {
  const navigate = useNavigate();
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Model | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [drawer, setDrawer] = useState<Model | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchModels = async () => {
    try {
      const res = await api.get('/models');
      setModels(res.data || []);
    } catch (err: any) {
      console.error('Failed to fetch models', err);
      const errorMsg = err.response?.data?.error || err.message || 'Could not load models';
      toast.error(errorMsg);
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportModel = (m: Model) => {
    exportToJSON(`${m.name}_v${m.version || 1}_spec`, {
      id: m._id,
      name: m.name,
      algorithm: m.algorithm,
      version: m.version || 1,
      status: m.status,
      metrics: m.metrics,
      exportedAt: new Date().toISOString()
    });
    toast.success(`Exported ${m.name} specifications as JSON`);
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const deploy = async (m: Model) => {
    try {
      await api.post(`/models/${m._id}/deploy`);
      toast.success(`${m.name} deployed to production`);
      fetchModels();
    } catch (err) {
      toast.error('Deployment failed');
    }
  };

  const archive = async (m: Model) => {
    // This could be an API call if status 'archived' is supported
    toast(`${m.name} archived`);
  };

  const onDelete = async (m: Model) => {
    try {
      await api.delete(`/models/${m._id}`);
      toast.success(`${m.name} deleted`);
      setDeleteTarget(null);
      fetchModels();
    } catch (err) {
      toast.error('Failed to delete model');
    }
  };

  const toggleFav = (id: string) => {
    setFavorites((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);
  };

  const toggleSelect = (id: string) => {
    setSelected((p) => p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : (toast.error('Max 3 models to compare'), p));
  };

  const filteredModels = models.filter(m =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.algorithm?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const compareModels = models.filter((m) => selected.includes(m._id));

  const columns: ColumnDef<Model>[] = [
    {
      header: 'Model',
      accessorKey: 'name',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {compareMode && (
            <input
              type="checkbox"
              checked={selected.includes(row.original._id)}
              onChange={() => toggleSelect(row.original._id)}
              className="rounded border-ink-300 text-primary-600"
            />
          )}
          <button onClick={() => toggleFav(row.original._id)} className="rounded-lg p-0.5">
            <Star className={cn('h-3.5 w-3.5', favorites.includes(row.original._id) ? 'fill-warning-400 text-warning-400' : 'text-ink-300 hover:text-warning-400')} />
          </button>
          <div className="h-9 w-9 rounded-xl bg-secondary-100 dark:bg-secondary-500/20 flex items-center justify-center text-secondary-600">
            <Boxes className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-ink-900 dark:text-ink-50">{row.original.name}</p>
            <p className="text-[10px] font-mono text-ink-400 uppercase">{row.original._id.slice(-8)}</p>
          </div>
        </div>
      ),
    },
    { header: 'Algorithm', accessorKey: 'algorithm', cell: (i: any) => <Badge variant="neutral">{i.getValue() || 'N/A'}</Badge> },
    { header: 'Version', accessorKey: 'version', cell: (i: any) => <span className="inline-flex items-center gap-1 text-ink-600 dark:text-ink-300"><GitBranch className="h-3 w-3" />{i.getValue() || 1}</span> },
    {
      header: 'Accuracy',
      id: 'accuracy',
      accessorFn: (row: Model) => row.metrics?.accuracy,
      cell: (i: any) => <span className="font-semibold">{i.getValue() !== undefined ? `${((i.getValue() as number) * 100).toFixed(1)}%` : '—'}</span>
    },
    { header: 'Created', accessorKey: 'createdAt', cell: (i: any) => formatDate(i.getValue() as string) },
    { header: 'Status', accessorKey: 'status', cell: (i: any) => <Badge variant={statusVariant[i.getValue() as string] || 'primary'} dot>{i.getValue() as string || 'trained'}</Badge> },
    {
      header: 'Actions', id: 'actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setDrawer(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-primary-600 transition" aria-label="Metadata"><Eye className="h-4 w-4" /></button>
          {row.original.status === 'deployed' && (
            <button onClick={() => navigate(`/app/monitoring/${row.original._id}`)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-accent-600 transition" aria-label="Monitor"><Activity className="h-4 w-4" /></button>
          )}
          {row.original.status !== 'deployed' ? (
            <button onClick={() => deploy(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-success-600 transition" aria-label="Deploy"><Rocket className="h-4 w-4" /></button>
          ) : (
            <button onClick={() => archive(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-warning-600 transition" aria-label="Archive"><Archive className="h-4 w-4" /></button>
          )}
          <button onClick={() => setDeleteTarget(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-danger-600 transition" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Management"
        description="Version, deploy, and govern your trained models."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Models' }]}
        actions={
          <div className="flex items-center gap-2">
            {compareMode && selected.length >= 2 && (
              <Button leftIcon={<GitCompare className="h-4 w-4" />} onClick={() => setShowCompare(true)}>Compare ({selected.length})</Button>
            )}
            <Button variant={compareMode ? 'primary' : 'outline'} leftIcon={<GitCompare className="h-4 w-4" />} onClick={() => { setCompareMode((p) => !p); setSelected([]); }}>
              {compareMode ? 'Exit compare' : 'Compare models'}
            </Button>
            <div className="flex rounded-xl border border-ink-200 dark:border-ink-700 overflow-hidden bg-white dark:bg-ink-900">
              <button onClick={() => setViewMode('list')} className={cn('p-2.5 transition', viewMode === 'list' ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/10' : 'text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800')}><List className="h-4 w-4" /></button>
              <button onClick={() => setViewMode('grid')} className={cn('p-2.5 transition', viewMode === 'grid' ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/10' : 'text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800')}><Grid3x3 className="h-4 w-4" /></button>
            </div>
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <Input
            placeholder="Search models by name or algorithm..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" leftIcon={<Filter className="h-4 w-4" />}>Filters</Button>
      </div>

      {/* Stat strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Total models', value: models.length, color: 'primary' },
          { label: 'Deployed', value: models.filter((m) => m.status === 'deployed').length, color: 'success' },
          { label: 'Trained', value: models.filter((m) => m.status !== 'deployed' && m.status !== 'archived').length, color: 'secondary' },
          { label: 'Archived', value: models.filter((m) => m.status === 'archived').length, color: 'neutral' },
        ].map((s) => (
          <Card key={s.label} className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-ink-400 uppercase tracking-wider font-semibold">{s.label}</p>
              <p className="text-2xl font-bold text-ink-900 dark:text-ink-50">{s.value}</p>
            </div>
            <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center',
              s.color === 'primary' && 'bg-primary-100 text-primary-600 dark:bg-primary-500/20',
              s.color === 'success' && 'bg-success-100 text-success-600 dark:bg-success-500/20',
              s.color === 'secondary' && 'bg-secondary-100 text-secondary-600 dark:bg-secondary-500/20',
              s.color === 'neutral' && 'bg-ink-100 text-ink-500 dark:bg-ink-800',
            )}>
              <Boxes className="h-5 w-5" />
            </div>
          </Card>
        ))}
      </div>

      {/* Grid or List view */}
      {viewMode === 'list' ? (
        <Card className="overflow-hidden">
          <DataTable data={filteredModels} columns={columns} />
          {filteredModels.length === 0 && (
            <div className="text-center py-12">
              <Boxes className="h-12 w-12 text-ink-200 mx-auto mb-3" />
              <p className="text-ink-500 font-medium">No models found</p>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredModels.map((m, i) => (
            <motion.div
              key={m._id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card hover className="group relative h-full flex flex-col">
                {compareMode && (
                  <input
                    type="checkbox"
                    checked={selected.includes(m._id)}
                    onChange={() => toggleSelect(m._id)}
                    className="absolute top-3 right-3 rounded border-ink-300 text-primary-600 z-10"
                  />
                )}
                <button onClick={() => toggleFav(m._id)} className="absolute top-3 right-3 rounded-lg p-1">
                  <Star className={cn('h-4 w-4', favorites.includes(m._id) ? 'fill-warning-400 text-warning-400' : 'text-ink-300 hover:text-warning-400')} />
                </button>
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-secondary-500/20 to-primary-500/20 flex items-center justify-center text-secondary-600 mb-4">
                  <BrainCircuit className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-ink-900 dark:text-ink-50 text-lg">{m.name}</h3>
                <p className="text-xs text-ink-400 mt-0.5">{m.algorithm || 'Algorithm N/A'} · v{m.version || 1}</p>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-ink-900 dark:text-ink-50">{((m.metrics?.accuracy || 0) * 100).toFixed(1)}%</p>
                    <p className="text-[10px] text-ink-400 uppercase tracking-widest font-bold">accuracy</p>
                  </div>
                  <Badge variant={statusVariant[m.status] || 'primary'} dot>{m.status || 'trained'}</Badge>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center flex-1">
                  {[
                    { label: 'F1', val: m.metrics?.f1_score || 0 },
                    { label: 'Prec.', val: m.metrics?.precision || 0 },
                    { label: 'Recall', val: m.metrics?.recall || 0 }
                  ].map(stat => (
                    <div key={stat.label} className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-2 border border-ink-100/50 dark:border-ink-700/50">
                      <p className="text-xs font-bold text-ink-900 dark:text-ink-50">{stat.val.toFixed(2)}</p>
                      <p className="text-[10px] text-ink-400">{stat.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" leftIcon={<Eye className="h-3.5 w-3.5" />} onClick={() => setDrawer(m)}>Details</Button>
                  {m.status === 'deployed' ? (
                    <Button size="sm" variant="outline" className="flex-1 border-accent-200 text-accent-600 hover:bg-accent-50" leftIcon={<Activity className="h-3.5 w-3.5" />} onClick={() => navigate(`/app/monitoring/${m._id}`)}>Monitor</Button>
                  ) : (
                    <Button size="sm" className="flex-1" leftIcon={<Rocket className="h-3.5 w-3.5" />} onClick={() => deploy(m)}>Deploy</Button>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
          {filteredModels.length === 0 && (
            <div className="col-span-full text-center py-20 bg-ink-50/50 dark:bg-ink-800/20 rounded-3xl border-2 border-dashed border-ink-200 dark:border-ink-700">
              <Boxes className="h-12 w-12 text-ink-300 mx-auto mb-4 opacity-50" />
              <h4 className="text-lg font-bold text-ink-900 dark:text-ink-50">No models found</h4>
              <p className="text-ink-400 text-sm mt-1">Try refining your search or train a new model.</p>
            </div>
          )}
        </div>
      )}

      {/* Compare modal */}
      <Modal open={showCompare} onClose={() => setShowCompare(false)} title="Side-by-Side Comparison" description={`Evaluating ${compareModels.length} candidate models`} size="xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-200 dark:border-ink-700">
                <th className="text-left p-4 font-semibold text-ink-500 uppercase tracking-widest text-[10px]">Metric</th>
                {compareModels.map((m) => (
                  <th key={m._id} className="text-center p-4 font-bold text-ink-900 dark:text-ink-50">{m.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { label: 'Algorithm', get: (m: Model) => m.algorithm },
                { label: 'Version', get: (m: Model) => `v${m.version || 1}` },
                { label: 'Accuracy', get: (m: Model) => `${((m.metrics?.accuracy || 0) * 100).toFixed(1)}%`, highlight: true },
                { label: 'F1 Score', get: (m: Model) => (m.metrics?.f1_score || 0).toFixed(3), highlight: true },
                { label: 'Precision', get: (m: Model) => (m.metrics?.precision || 0).toFixed(3) },
                { label: 'Recall', get: (m: Model) => (m.metrics?.recall || 0).toFixed(3) },
                { label: 'Status', get: (m: Model) => m.status },
              ].map((row) => {
                const values = compareModels.map(row.get);
                const numericValues = values.map(v => parseFloat(String(v).replace('%', '')));
                const bestIdx = row.highlight ? numericValues.indexOf(Math.max(...numericValues)) : -1;

                return (
                  <tr key={row.label} className="border-b border-ink-100 dark:border-ink-800 last:border-0">
                    <td className="p-4 font-medium text-ink-500">{row.label}</td>
                    {compareModels.map((m, i) => (
                      <td key={m._id} className={cn('text-center p-4', i === bestIdx && 'text-success-600 font-bold bg-success-50/30 dark:bg-success-500/5')}>
                        {String(values[i])}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Metadata drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(null)}
              className="fixed inset-0 z-40 bg-ink-950/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: 400 }}
              animate={{ x: 0 }}
              exit={{ x: 400 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-[450px] bg-white dark:bg-ink-900 shadow-2xl border-l border-ink-200 dark:border-ink-800 overflow-y-auto"
            >
              <div className="sticky top-0 bg-white/80 dark:bg-ink-900/80 backdrop-blur-md border-b border-ink-100 dark:border-ink-800 p-6 flex items-center justify-between z-10">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-secondary-100 dark:bg-secondary-500/20 flex items-center justify-center text-secondary-600">
                    <BrainCircuit className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-ink-900 dark:text-ink-50">{drawer.name}</h3>
                    <p className="text-xs font-mono text-ink-400 uppercase tracking-widest">{drawer._id}</p>
                  </div>
                </div>
                <button onClick={() => setDrawer(null)} className="rounded-xl p-2 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 transition">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-8">
                <section>
                  <h4 className="text-xs font-bold text-ink-400 uppercase tracking-[0.2em] mb-4">Core Performance</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      ['Algorithm', drawer.algorithm || 'N/A'],
                      ['Version', `v${drawer.version || 1}`],
                      ['Accuracy', ((drawer.metrics?.accuracy || 0) * 100).toFixed(1) + '%'],
                      ['F1 Score', (drawer.metrics?.f1_score || 0).toFixed(3)],
                      ['Precision', (drawer.metrics?.precision || 0).toFixed(3)],
                      ['Recall', (drawer.metrics?.recall || 0).toFixed(3)],
                      ['Created', formatDate(drawer.createdAt)],
                      ['Status', drawer.status || 'trained']
                    ].map(([l, v]) => (
                      <div key={l} className="rounded-2xl bg-ink-50 dark:bg-ink-800/40 p-4 border border-ink-100 dark:border-ink-700/50">
                        <p className="text-[10px] text-ink-400 font-bold uppercase tracking-wider">{l}</p>
                        <p className="text-sm font-bold text-ink-900 dark:text-ink-50 mt-1">{v}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h4 className="text-xs font-bold text-ink-400 uppercase tracking-[0.2em] mb-3">Capabilities</h4>
                  <div className="flex flex-wrap gap-2">
                    {['classification', 'tabular', drawer.algorithm?.toLowerCase(), 'v'+(drawer.version || 1)].filter(Boolean).map((t) => (
                      <Badge key={t} variant="primary" className="px-3 py-1 text-[10px]">{t}</Badge>
                    ))}
                    <Badge variant="success" className="px-3 py-1 text-[10px]">Optimized</Badge>
                  </div>
                </section>

                <div className="pt-6 flex gap-3">
                  <Button className="flex-1 py-6" leftIcon={<Rocket className="h-5 w-5" />} onClick={() => { deploy(drawer); setDrawer(null); }}>Deploy Model</Button>
                  <Button variant="outline" className="py-6" leftIcon={<Download className="h-5 w-5" />} onClick={() => handleExportModel(drawer)}>Export JSON</Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Delete modal */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Model Instance" size="sm"
        footer={<><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={() => deleteTarget && onDelete(deleteTarget)}>Confirm Delete</Button></>}
      >
        <p className="text-sm text-ink-600 dark:text-ink-300">Are you sure you want to permanently delete <span className="font-bold text-ink-900 dark:text-ink-50">{deleteTarget?.name}</span>? This will remove all associated metrics and the saved weight file.</p>
      </Modal>
    </div>
  );
}
