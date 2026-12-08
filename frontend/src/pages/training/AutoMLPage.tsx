import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Sparkles, Trophy, GitCompare, Clock, Zap, CheckCircle2, Play, Loader2, Database } from 'lucide-react';
import { PageHeader, Card, Button, Badge, Select, EmptyState } from '../../components/ui';
import api from '../../services/api';
import { cn } from '../../utils';

interface AutoMLResult {
  rank: number;
  name: string;
  algorithm: string;
  accuracy: number;
  f1_score: number;
  training_time: number;
  status: 'best' | 'candidate';
  id?: string;
}

export default function AutoMLPage() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [running, setRunning] = useState(false);
  const [leaderboard, setLeaderboard] = useState<AutoMLResult[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await api.get('/datasets/project/all');
        setDatasets(res.data);
        if (res.data.length > 0) {
          setDatasetId(res.data[0]._id);
          const firstDs = res.data[0];
          if (firstDs.columns?.length > 0) setTargetColumn(firstDs.columns[0]);
        }
      } catch (err) {
        toast.error('Failed to load datasets');
      } finally {
        setLoading(false);
      }
    };
    fetchDatasets();
  }, []);

  const handleDatasetChange = (id: string) => {
    setDatasetId(id);
    const ds = datasets.find(d => d._id === id);
    if (ds?.columns?.length > 0) setTargetColumn(ds.columns[0]);
  };

  const runAutoML = async () => {
    if (!datasetId || !targetColumn) return toast.error('Dataset and target required');

    setRunning(true);
    setLeaderboard([]);
    try {
      const res = await api.post('/automl/run', {
        projectId: 'all',
        datasetId,
        config: { targetColumn }
      }, {
        timeout: 330000
      });

      if (res.data.leaderboard && res.data.leaderboard.length > 0) {
        setLeaderboard(res.data.leaderboard);
        toast.success('AutoML search complete!');
      } else {
        toast.error('No models could be trained on this dataset configuration');
      }
    } catch (err: any) {
      console.error(err);
      const message = err.code === 'ECONNABORTED'
        ? 'AutoML took too long. Try a smaller dataset or fewer features.'
        : err.response?.data?.error || 'AutoML kernel execution failed';
      toast.error(message);
    } finally {
      setRunning(false);
    }
  };

  const toggleCompare = (name: string) =>
    setSelected((p) => (p.includes(name) ? p.filter((n) => n !== name) : [...p, name].slice(-3)));

  const best = leaderboard.find(l => l.status === 'best') || leaderboard[0];

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  if (datasets.length === 0) return <EmptyState title="No Datasets" description="Upload a dataset first to run AutoML." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AutoML Execution"
        description="Automatically search, compare, and rank models to find the best performer."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'AutoML' }]}
        actions={
          <div className="flex items-center gap-3">
            <Select
              options={datasets.map((d) => ({ value: d._id, label: d.name }))}
              value={datasetId}
              onChange={(e) => handleDatasetChange(e.target.value)}
              className="w-64"
            />
             {datasets.find(d => d._id === datasetId)?.columns && (
               <Select
                options={datasets.find(d => d._id === datasetId).columns.map((c: string) => ({ value: c, label: c }))}
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                className="w-48"
               />
             )}
            <Button
              leftIcon={running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              loading={running}
              onClick={runAutoML}
              disabled={running}
            >
              Run AutoML
            </Button>
          </div>
        }
      />

      {/* Best model highlight */}
      <AnimatePresence>
        {best && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="mb-6 relative overflow-hidden border-warning-500/30 bg-warning-50/10 dark:bg-warning-500/5">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Trophy className="h-40 w-40" />
              </div>
              <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="h-16 w-16 rounded-3xl bg-gradient-to-br from-warning-400 to-warning-600 flex items-center justify-center shadow-lg shadow-warning-500/20">
                    <Trophy className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-2xl font-black text-ink-900 dark:text-ink-50 uppercase tracking-tight">{best.name}</h3>
                      <Badge variant="success" className="px-2 py-0.5 text-[10px] font-black uppercase">Winner</Badge>
                    </div>
                    <p className="text-sm font-bold text-ink-500 dark:text-ink-400 uppercase tracking-widest">
                      {best.algorithm} · {best.training_time.toFixed(1)}s Latency
                    </p>
                  </div>
                </div>
                <div className="flex gap-10">
                  <div className="text-center">
                    <p className="text-4xl font-black text-primary-600">{(best.accuracy * 100).toFixed(1)}%</p>
                    <p className="text-[10px] font-bold text-ink-400 uppercase tracking-widest mt-1">Accuracy</p>
                  </div>
                  <div className="text-center">
                    <p className="text-4xl font-black text-ink-900 dark:text-ink-50">{best.f1_score.toFixed(3)}</p>
                    <p className="text-[10px] font-bold text-ink-400 uppercase tracking-widest mt-1">F1 Score</p>
                  </div>
                </div>
                <Button className="py-6 px-8" leftIcon={<Zap className="h-5 w-5" />} onClick={() => toast.success('Best model scheduled for deployment')}>Deploy Winner</Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leaderboard */}
      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-ink-100 dark:border-ink-800">
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-primary-600" />
            <h3 className="font-black text-lg uppercase tracking-tight">Competition Leaderboard</h3>
          </div>
          {selected.length > 0 && (
            <Button size="sm" variant="outline" leftIcon={<GitCompare className="h-4 w-4" />} onClick={() => toast(`Comparing models...`)}>
              Compare Selected ({selected.length})
            </Button>
          )}
        </div>

        {leaderboard.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50/50 dark:bg-ink-900/50 text-[10px] font-black uppercase tracking-[0.2em] text-ink-400">
                <tr>
                  {['Rank', 'Model Name', 'Kernel', 'Accuracy', 'F1 Score', 'Wall Time', 'Status', ''].map((h) => (
                    <th key={h} className="px-6 py-4 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {leaderboard.map((row, i) => (
                  <motion.tr
                    key={row.rank}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={cn(
                      'hover:bg-ink-50 dark:hover:bg-ink-800/40 transition-colors group',
                      row.status === 'best' && 'bg-warning-50/30 dark:bg-warning-500/5'
                    )}
                  >
                    <td className="px-6 py-4 text-center">
                      <span className={cn('inline-flex h-8 w-8 items-center justify-center rounded-xl font-black text-xs shadow-sm',
                        row.rank === 1 ? 'bg-warning-400 text-white' : 'bg-ink-100 text-ink-500 dark:bg-ink-800')}>
                        {row.rank}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-ink-900 dark:text-ink-50">{row.name}</td>
                    <td className="px-6 py-4 text-xs font-mono text-ink-500">{row.algorithm}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-24 rounded-full bg-ink-200 dark:bg-ink-700 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full gradient-bg"
                            initial={{ width: 0 }}
                            animate={{ width: `${row.accuracy * 100}%` }}
                            transition={{ duration: 1, delay: 0.2 + i * 0.1 }}
                          />
                        </div>
                        <span className="font-bold text-ink-900 dark:text-ink-50">{(row.accuracy * 100).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-ink-600 dark:text-ink-400">{row.f1_score.toFixed(3)}</td>
                    <td className="px-6 py-4 text-ink-500"><span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{row.training_time.toFixed(1)}s</span></td>
                    <td className="px-6 py-4">{row.status === 'best' ? <Badge variant="success" dot className="font-bold uppercase tracking-widest text-[9px]">Best</Badge> : <Badge variant="neutral" className="text-[9px] uppercase tracking-widest opacity-50">Candidate</Badge>}</td>
                    <td className="px-6 py-4">
                      <input type="checkbox" checked={selected.includes(row.name)} onChange={() => toggleCompare(row.name)} className="rounded-lg border-ink-300 text-primary-600 focus:ring-primary-500 cursor-pointer" />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-24 text-center">
            <div className="h-20 w-20 rounded-[2rem] bg-ink-50 dark:bg-ink-900 flex items-center justify-center mx-auto mb-6">
              <Database className="h-10 w-10 text-ink-200" />
            </div>
            <h4 className="text-xl font-bold text-ink-900 dark:text-ink-50">No Competition History</h4>
            <p className="text-ink-400 max-w-sm mx-auto mt-2">Select a dataset and target above to trigger the AutoML search engine.</p>
          </div>
        )}
      </Card>

      {/* Recommendation */}
      <AnimatePresence>
        {leaderboard.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="mt-6 bg-primary-50/20 border-primary-100 dark:bg-primary-500/5 dark:border-primary-500/20">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-primary-100 dark:bg-primary-500/20 text-primary-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="font-black text-primary-900 dark:text-primary-100 uppercase tracking-tight">AI Deployment Strategy</h3>
              </div>
              <p className="text-sm leading-relaxed text-ink-700 dark:text-ink-300">
                The AutoML kernel has verified <span className="font-black text-primary-600">{best.name}</span> as the optimal choice for this dataset.
                It achieved a <span className="font-bold">{(best.accuracy * 100).toFixed(1)}% accuracy</span> score.
                {leaderboard.length > 3 && (
                  <> If inference speed is your primary constraint, <span className="font-bold">{leaderboard[leaderboard.length-1].name}</span> is a valid lightweight alternative.</>
                )}
              </p>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
