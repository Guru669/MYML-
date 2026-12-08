import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Lightbulb, Database, Target, TrendingUp, Clock, Gauge, Layers,
  Check, X, Sparkles, ChevronRight, Zap, Brain, Activity,
  ArrowRight,
} from 'lucide-react';
import { PageHeader, Card, Button, Badge } from '../../components/ui';
import api from '../../services/api';
import { cn } from '../../utils';

type ProblemType = 'classification' | 'regression' | 'clustering';

interface Algorithm {
  name: string;
  category: string;
  accuracy: number;
  trainTime: string;
  interpretability: 'High' | 'Medium' | 'Low';
  bestFor: string;
  pros: string[];
  cons: string[];
  score: number;
  recommended?: boolean;
}

interface Dataset {
  _id: string;
  name: string;
  rowCount?: number;
  columns?: string[];
  qualityScore?: number;
}

const PROBLEM_TYPES: { id: ProblemType; label: string; icon: typeof Target; desc: string }[] = [
  { id: 'classification', label: 'Classification', icon: Target, desc: 'Predict discrete categories' },
  { id: 'regression', label: 'Regression', icon: TrendingUp, desc: 'Predict continuous values' },
  { id: 'clustering', label: 'Clustering', icon: Layers, desc: 'Discover groupings in data' },
];

const getAlgoIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes('forest') || n.includes('tree')) return Layers;
  if (n.includes('boost') || n.includes('zap')) return Zap;
  if (n.includes('linear') || n.includes('logistic') || n.includes('regression')) return Activity;
  if (n.includes('neural') || n.includes('deep')) return Brain;
  if (n.includes('svm') || n.includes('vector') || n.includes('target')) return Target;
  return Brain;
};

function isAlgorithm(value: unknown): value is Algorithm {
  if (typeof value !== 'object' || value === null) return false;
  const algorithm = value as Record<string, unknown>;
  return typeof algorithm.name === 'string'
    && typeof algorithm.category === 'string'
    && typeof algorithm.accuracy === 'number'
    && typeof algorithm.trainTime === 'string'
    && (algorithm.interpretability === 'High'
      || algorithm.interpretability === 'Medium'
      || algorithm.interpretability === 'Low')
    && typeof algorithm.bestFor === 'string'
    && Array.isArray(algorithm.pros)
    && algorithm.pros.every((item) => typeof item === 'string')
    && Array.isArray(algorithm.cons)
    && algorithm.cons.every((item) => typeof item === 'string')
    && typeof algorithm.score === 'number';
}

export default function RecommendationPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [problemType, setProblemType] = useState<ProblemType>('classification');
  const [analyzed, setAnalyzed] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedAlgo, setSelectedAlgo] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<Algorithm[]>([]);

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await api.get('/datasets/project/all');
        setDatasets(res.data);
        if (res.data.length > 0) setSelectedDataset(res.data[0]);
      } catch (err) {
        console.error('Failed to fetch datasets', err);
      }
    };
    fetchDatasets();
  }, []);

  const topPick = recommendations[0];
  const detailAlgo = recommendations.find((a) => a.name === selectedAlgo) || topPick;

  const runAnalysis = async () => {
    if (!selectedDataset) return;
    setAnalyzing(true);
    setAnalyzed(false);
    try {
      const res = await api.post('/assistant/recommend', {
        datasetId: selectedDataset._id,
        problemType
      });
      const data = res.data?.algorithms;
      if (!Array.isArray(data) || !data.every(isAlgorithm)) {
        throw new Error('AI service returned invalid recommendation data');
      }
      setRecommendations(data.map((algorithm, index) => ({
        ...algorithm,
        recommended: algorithm.recommended || index === 0,
      })));
      setAnalyzed(true);
      setSelectedAlgo(null);
      toast.success('AI Analysis complete — recommendations ready');
    } catch (err) {
      toast.error('Failed to get AI recommendations');
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const datasetInsights = useMemo(() => {
    const d = selectedDataset;
    if (!d) return [];
    const insights: { label: string; value: string; icon: typeof Database; tone: 'neutral' | 'success' | 'warning' }[] = [
      { label: 'Rows', value: (d.rowCount || 0).toLocaleString(), icon: Database, tone: 'neutral' },
      { label: 'Columns', value: (d.columns?.length || 0).toString(), icon: Layers, tone: 'neutral' },
      { label: 'Data Quality', value: `${d.qualityScore || 0}%`, icon: Gauge, tone: (d.qualityScore || 0) >= 90 ? 'success' : 'warning' },
      // ... missing values not in dataset record yet, simplified
    ];
    return insights;
  }, [selectedDataset]);

  return (
    <div>
      <PageHeader
        title="Model Recommendation Engine"
        description="Analyze your dataset and get intelligent algorithm recommendations tailored to your data profile."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Recommendations' }]}
        actions={
          <Button leftIcon={<Sparkles className="h-4 w-4" />} onClick={runAnalysis} loading={analyzing}>
            {analyzed ? 'Re-run analysis' : 'Analyze & recommend'}
          </Button>
        }
      />

      {/* Step 1: Dataset + Problem Type selection */}
      <div className="grid gap-6 lg:grid-cols-3 mb-6">
        {/* Dataset selector */}
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Database className="h-5 w-5 text-primary-600" />
            <h3 className="font-bold text-ink-900 dark:text-ink-50">Select Dataset</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {datasets.map((d) => (
              <button
                key={d._id}
                onClick={() => { setSelectedDataset(d); setAnalyzed(false); }}
                className={cn(
                  'text-left rounded-xl border p-3 transition',
                  selectedDataset?._id === d._id
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10 ring-1 ring-primary-500'
                    : 'border-ink-200 dark:border-ink-700 hover:border-primary-400',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-ink-900 dark:text-ink-50">{d.name}</span>
                  <Badge variant="neutral">{d.rowCount?.toLocaleString()} rows</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-400">
                  {d.columns?.length || 0} columns · {d.qualityScore}% quality
                </p>
              </button>
            ))}
          </div>
        </Card>

        {/* Problem type */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-5 w-5 text-secondary-600" />
            <h3 className="font-bold text-ink-900 dark:text-ink-50">Problem Type</h3>
          </div>
          <div className="space-y-2">
            {PROBLEM_TYPES.map((p) => (
              <button
                key={p.id}
                onClick={() => { setProblemType(p.id); setAnalyzed(false); }}
                className={cn(
                  'w-full text-left rounded-xl border p-3 transition flex items-center gap-3',
                  problemType === p.id
                    ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-500/10 ring-1 ring-secondary-500'
                    : 'border-ink-200 dark:border-ink-700 hover:border-secondary-400',
                )}
              >
                <div className={cn(
                  'h-9 w-9 rounded-lg flex items-center justify-center shrink-0',
                  problemType === p.id ? 'bg-secondary-500 text-white' : 'bg-ink-100 dark:bg-ink-800 text-ink-500',
                )}>
                  <p.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-ink-900 dark:text-ink-50">{p.label}</p>
                  <p className="text-xs text-ink-400">{p.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Dataset insights */}
      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Gauge className="h-5 w-5 text-accent-600" />
          <h3 className="font-bold text-ink-900 dark:text-ink-50">Dataset Profile</h3>
          <span className="text-sm text-ink-400">— {selectedDataset?.name || 'Select a dataset'}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {datasetInsights.map((insight) => (
            <div key={insight.label} className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <insight.icon className="h-3.5 w-3.5 text-ink-400" />
                <span className="text-xs text-ink-400">{insight.label}</span>
              </div>
              <p className={cn(
                'text-lg font-bold',
                insight.tone === 'success' && 'text-success-600',
                insight.tone === 'warning' && 'text-warning-600',
                insight.tone === 'neutral' && 'text-ink-900 dark:text-ink-50',
              )}>{insight.value}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Analyzing state */}
      <AnimatePresence>
        {analyzing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                className="h-16 w-16 rounded-full border-4 border-primary-500/20 border-t-primary-500"
              />
              <Brain className="absolute inset-0 m-auto h-6 w-6 text-primary-600" />
            </div>
            <p className="mt-4 text-sm text-ink-500 dark:text-ink-400">Analyzing dataset characteristics and scoring algorithms…</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {!analyzed && !analyzing && (
        <Card className="!p-12">
          <div className="text-center">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center mb-4">
              <Lightbulb className="h-8 w-8 text-primary-600" />
            </div>
            <h3 className="text-lg font-bold text-ink-900 dark:text-ink-50">Ready to find your best model</h3>
            <p className="mt-2 text-sm text-ink-500 dark:text-ink-400 max-w-md mx-auto">
              Select a dataset and problem type, then click "Analyze & recommend" to get AI-driven algorithm suggestions tailored to your data.
            </p>
          </div>
        </Card>
      )}

      {/* Results */}
      {analyzed && !analyzing && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {/* Top pick banner */}
          {topPick && (
            <Card className="!p-0 overflow-hidden">
              <div className="relative gradient-bg p-6 sm:p-8 text-white">
                <div className="absolute inset-0 grid-pattern opacity-20" />
                <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
                    {(() => { const Icon = getAlgoIcon(topPick.name); return <Icon className="h-7 w-7" />; })()}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="h-4 w-4" />
                      <span className="text-sm font-medium text-white/80">Top recommendation</span>
                    </div>
                    <h3 className="text-2xl font-bold">{topPick.name}</h3>
                    <p className="mt-1 text-white/80 text-sm">{topPick.bestFor}</p>
                  </div>
                  <div className="flex gap-6">
                    <div className="text-center">
                      <p className="text-3xl font-extrabold">{topPick.score}</p>
                      <p className="text-xs text-white/70">Match score</p>
                    </div>
                    <div className="text-center">
                      <p className="text-3xl font-extrabold">{topPick.accuracy}%</p>
                      <p className="text-xs text-white/70">Est. accuracy</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recommendation list */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-ink-900 dark:text-ink-50">Ranked Recommendations</h3>
                <Badge variant="neutral">{recommendations.length} algorithms</Badge>
              </div>
              {recommendations.map((algo, idx) => (
                <motion.div
                  key={algo.name}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.08 }}
                >
                  <Card
                    className={cn(
                      '!p-4 cursor-pointer transition',
                      selectedAlgo === algo.name && 'ring-2 ring-primary-500',
                      algo.recommended && !selectedAlgo && 'border-primary-300 dark:border-primary-500/40',
                    )}
                  >
                    <button onClick={() => setSelectedAlgo(algo.name)} className="w-full text-left">
                      <div className="flex items-center gap-4">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink-100 dark:bg-ink-800 text-sm font-bold text-ink-500 shrink-0">
                          {idx + 1}
                        </span>
                        <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', algo.recommended ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600' : 'bg-ink-100 dark:bg-ink-800 text-ink-500')}>
                          {(() => { const Icon = getAlgoIcon(algo.name); return <Icon className="h-5 w-5" />; })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-ink-900 dark:text-ink-50">{algo.name}</span>
                            {algo.recommended && <Badge variant="success" dot>Best match</Badge>}
                            <Badge variant="neutral">{algo.category}</Badge>
                          </div>
                          <p className="text-xs text-ink-400 mt-0.5 truncate">{algo.bestFor}</p>
                        </div>
                        <div className="hidden sm:flex items-center gap-6 shrink-0">
                          <div className="text-center">
                            <p className="text-lg font-bold text-ink-900 dark:text-ink-50">{algo.score}</p>
                            <p className="text-xs text-ink-400">score</p>
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-bold text-ink-900 dark:text-ink-50">{algo.accuracy}%</p>
                            <p className="text-xs text-ink-400">accuracy</p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-semibold text-ink-600 dark:text-ink-300 flex items-center gap-1">
                              <Clock className="h-3 w-3" />{algo.trainTime}
                            </p>
                            <p className="text-xs text-ink-400">train time</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-ink-300 shrink-0" />
                      </div>
                      {/* Score bar */}
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${algo.score}%` }}
                            transition={{ duration: 0.6, delay: 0.2 + idx * 0.08 }}
                            className={cn('h-full rounded-full', algo.recommended ? 'gradient-bg' : 'bg-primary-400')}
                          />
                        </div>
                        <span className="text-xs text-ink-400 w-10 text-right">{algo.score}/100</span>
                      </div>
                    </button>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Detail panel */}
            <div className="lg:col-span-1">
              <Card className="sticky top-6">
                {detailAlgo && (
                  <>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="h-12 w-12 rounded-2xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center">
                        {(() => { const Icon = getAlgoIcon(detailAlgo.name); return <Icon className="h-6 w-6 text-primary-600" />; })()}
                      </div>
                      <div>
                        <h3 className="font-bold text-ink-900 dark:text-ink-50">{detailAlgo.name}</h3>
                        <p className="text-xs text-ink-400">{detailAlgo.category}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="rounded-lg bg-ink-50 dark:bg-ink-800/60 p-2.5 text-center">
                        <p className="text-lg font-bold text-ink-900 dark:text-ink-50">{detailAlgo.score}</p>
                        <p className="text-xs text-ink-400">Match</p>
                      </div>
                      <div className="rounded-lg bg-ink-50 dark:bg-ink-800/60 p-2.5 text-center">
                        <p className="text-lg font-bold text-ink-900 dark:text-ink-50">{detailAlgo.accuracy}%</p>
                        <p className="text-xs text-ink-400">Accuracy</p>
                      </div>
                      <div className="rounded-lg bg-ink-50 dark:bg-ink-800/60 p-2.5 text-center">
                        <p className="text-sm font-bold text-ink-900 dark:text-ink-50">{detailAlgo.interpretability}</p>
                        <p className="text-xs text-ink-400">Interpret.</p>
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Best for</p>
                      <p className="text-sm text-ink-600 dark:text-ink-300">{detailAlgo.bestFor}</p>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs font-semibold text-success-600 uppercase tracking-wide mb-2 flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Strengths
                      </p>
                      <ul className="space-y-1.5">
                        {detailAlgo.pros.map((p) => (
                          <li key={p} className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
                            <Check className="h-3.5 w-3.5 text-success-500 shrink-0 mt-0.5" /> {p}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs font-semibold text-danger-600 uppercase tracking-wide mb-2 flex items-center gap-1">
                        <X className="h-3.5 w-3.5" /> Trade-offs
                      </p>
                      <ul className="space-y-1.5">
                        {detailAlgo.cons.map((c) => (
                          <li key={c} className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
                            <X className="h-3.5 w-3.5 text-danger-500 shrink-0 mt-0.5" /> {c}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      className="w-full"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                      onClick={() => toast.success(`Starting training with ${detailAlgo.name}…`)}
                    >
                      Train with {detailAlgo.name}
                    </Button>
                  </>
                )}
              </Card>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
