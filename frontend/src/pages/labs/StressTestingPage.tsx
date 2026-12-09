import { useEffect, useMemo, useState } from 'react';
import { Activity, RefreshCw, ShieldAlert, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Card, PageHeader } from '../../components/ui';
import api from '../../services/api';

interface ModelOption {
  _id: string;
  name: string;
  type?: string;
}

interface DatasetOption {
  _id: string;
  name: string;
  columns?: string[];
}

interface StressScenario {
  kind: 'gaussian_noise' | 'feature_shuffle';
  severity: number;
  column?: string;
}

interface StressRun {
  _id: string;
  modelId: string;
  datasetId: string;
  targetColumn: string;
  taskType: 'classification' | 'regression';
  sampleCount: number;
  baselineMetrics: Record<string, number>;
  scenarios: Array<{
    kind: string;
    column?: string;
    severity: number;
    metrics: Record<string, {
      baseline: number;
      mean: number;
      standardDeviation: number;
      degradation: number;
    }>;
  }>;
  warnings: string[];
  configuration: { seed: number; repeats: number };
  createdAt: string;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { error?: unknown; detail?: unknown } } }).response;
    if (response?.status === 503) {
      return 'The ML service is unavailable or still starting. Wait a few seconds, then try again.';
    }
    if (typeof response?.data?.error === 'string') return response.data.error;
    if (typeof response?.data?.detail === 'string') return response.data.detail;
  }
  return error instanceof Error ? error.message : 'Stress test failed';
}

export default function StressTestingPage() {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [datasets, setDatasets] = useState<DatasetOption[]>([]);
  const [history, setHistory] = useState<StressRun[]>([]);
  const [modelId, setModelId] = useState('');
  const [datasetId, setDatasetId] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [noiseEnabled, setNoiseEnabled] = useState(true);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [shuffleColumn, setShuffleColumn] = useState('');
  const [severity, setSeverity] = useState(0.1);
  const [seed, setSeed] = useState(42);
  const [repeats, setRepeats] = useState(1);
  const [selectedRun, setSelectedRun] = useState<StressRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const dataset = datasets.find(item => item._id === datasetId);
  const featureColumns = useMemo(
    () => (dataset?.columns || []).filter(column => column !== targetColumn),
    [dataset, targetColumn]
  );

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [modelResponse, datasetResponse, historyResponse] = await Promise.all([
        api.get('/models'),
        api.get('/datasets/project/all'),
        api.get('/stress-testing')
      ]);
      const nextModels = Array.isArray(modelResponse.data) ? modelResponse.data : [];
      const nextDatasets = Array.isArray(datasetResponse.data) ? datasetResponse.data : [];
      setModels(nextModels);
      setDatasets(nextDatasets);
      setHistory(Array.isArray(historyResponse.data) ? historyResponse.data : []);
      setModelId(current => current || nextModels[0]?._id || '');
      setDatasetId(current => current || nextDatasets[0]?._id || '');
    } catch (error) {
      console.error('Failed to load stress testing resources:', error);
      toast.error('Could not load models, datasets, or stress test history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  useEffect(() => {
    if (dataset?.columns?.length && !dataset.columns.includes(targetColumn)) {
      setTargetColumn(dataset.columns[dataset.columns.length - 1]);
    }
  }, [dataset, targetColumn]);

  const runStressTest = async () => {
    const scenarios: StressScenario[] = [];
    if (noiseEnabled) scenarios.push({ kind: 'gaussian_noise', severity });
    if (shuffleEnabled && shuffleColumn) {
      scenarios.push({ kind: 'feature_shuffle', severity, column: shuffleColumn });
    }
    if (!modelId || !datasetId || !targetColumn || scenarios.length === 0) {
      toast.error('Select a model, dataset, target, and at least one stress scenario');
      return;
    }
    setRunning(true);
    try {
      const response = await api.post('/stress-testing/run', {
        modelId,
        datasetId,
        targetColumn,
        scenarios,
        seed: Number(seed),
        repeats: Number(repeats)
      });
      setSelectedRun(response.data);
      const historyResponse = await api.get('/stress-testing');
      setHistory(Array.isArray(historyResponse.data) ? historyResponse.data : []);
      toast.success('Stress test completed and saved');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setRunning(false);
    }
  };

  const openRun = async (id: string) => {
    try {
      const response = await api.get(`/stress-testing/${id}`);
      setSelectedRun(response.data);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stress Testing Lab"
        description="Measure how an owned model performs under repeatable, controlled feature perturbations."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Stress Testing' }]}
        actions={<Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadWorkspace()}>Refresh</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-accent-500/10 p-3 text-accent-600 dark:text-accent-300"><Activity className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">Test configuration</h2>
              <p className="text-sm text-ink-500 dark:text-ink-400">Results use actual predictions on the selected dataset.</p>
            </div>
          </div>
          {loading ? <p className="text-sm text-ink-500">Loading resources…</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Model
                <select value={modelId} onChange={event => setModelId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a model</option>
                  {models.map(model => <option key={model._id} value={model._id}>{model.name} · {model.type || 'unknown task'}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Dataset
                <select value={datasetId} onChange={event => setDatasetId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a dataset</option>
                  {datasets.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Target column
                <select value={targetColumn} onChange={event => setTargetColumn(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a target</option>
                  {(dataset?.columns || []).map(column => <option key={column} value={column}>{column}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Severity (0.01-0.5)
                <input type="number" min={0.01} max={0.5} step={0.01} value={severity} onChange={event => setSeverity(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Seed
                <input type="number" min={0} max={4294967295} value={seed} onChange={event => setSeed(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Repeats (1-3)
                <input type="number" min={1} max={3} value={repeats} onChange={event => setRepeats(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              <div className="space-y-3 md:col-span-2">
                <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-300">
                  <input type="checkbox" checked={noiseEnabled} onChange={event => setNoiseEnabled(event.target.checked)} />
                  Add Gaussian noise to numeric features
                </label>
                <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-300">
                  <input type="checkbox" checked={shuffleEnabled} onChange={event => setShuffleEnabled(event.target.checked)} />
                  Shuffle values in one feature column
                </label>
                {shuffleEnabled && (
                  <select value={shuffleColumn} onChange={event => setShuffleColumn(event.target.value)} className="w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 text-sm dark:border-ink-700 dark:bg-ink-900/60">
                    <option value="">Select feature column</option>
                    {featureColumns.map(column => <option key={column} value={column}>{column}</option>)}
                  </select>
                )}
              </div>
              <div className="md:col-span-2">
                <Button loading={running} disabled={!models.length || !datasets.length} leftIcon={<Zap className="h-4 w-4" />} onClick={() => void runStressTest()}>
                  Run stress test
                </Button>
              </div>
            </div>
          )}
          <div className="mt-5 flex gap-3 rounded-2xl border border-warning-400/30 bg-warning-400/5 p-4 text-sm text-ink-600 dark:text-ink-300">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning-500" />
            <p>Baseline scores are measured on this selected dataset and are not an independent holdout estimate. Stress results describe only the configured perturbations, not production robustness.</p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Saved tests</h2>
          {history.length === 0 && <p className="text-sm text-ink-500">No stress tests yet.</p>}
          <ul className="max-h-96 space-y-2 overflow-auto">
            {history.map(run => (
              <li key={run._id}>
                <button type="button" onClick={() => void openRun(run._id)} className="w-full rounded-xl border border-ink-200 p-3 text-left hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/50">
                  <span className="block text-sm font-medium">{run.taskType} · {run.sampleCount} samples</span>
                  <span className="text-xs text-ink-500">{run.targetColumn} · {new Date(run.createdAt).toLocaleString()}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {selectedRun && (
        <Card>
          <h2 className="mb-1 font-semibold text-ink-900 dark:text-ink-50">Measured results</h2>
          <p className="mb-4 text-sm text-ink-500">{selectedRun.taskType} · {selectedRun.sampleCount} labeled rows · seed {selectedRun.configuration.seed} · {selectedRun.configuration.repeats} repeat(s)</p>
          <div className="space-y-4 overflow-x-auto">
            {selectedRun.scenarios.map((scenario, index) => (
              <section key={`${scenario.kind}-${index}`} className="rounded-2xl border border-ink-200 p-4 dark:border-ink-700">
                <h3 className="mb-3 text-sm font-semibold capitalize">{scenario.kind.replace(/_/g, ' ')}{scenario.column ? ` · ${scenario.column}` : ''} · severity {scenario.severity}</h3>
                <table className="min-w-full text-left text-sm">
                  <thead className="text-xs uppercase text-ink-500">
                    <tr>{['Metric', 'Baseline', 'Perturbed mean', 'Std. dev.', 'Degradation'].map(label => <th key={label} className="px-3 py-2">{label}</th>)}</tr>
                  </thead>
                  <tbody>
                    {Object.entries(scenario.metrics).map(([metric, values]) => (
                      <tr key={metric} className="border-t border-ink-200 dark:border-ink-700">
                        <td className="px-3 py-2 font-medium uppercase">{metric}</td>
                        {[values.baseline, values.mean, values.standardDeviation, values.degradation].map((value, valueIndex) => (
                          <td key={valueIndex} className="px-3 py-2">{value.toFixed(4)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
          {selectedRun.warnings.map(warning => <p key={warning} className="mt-3 text-xs text-warning-600 dark:text-warning-300">{warning}</p>)}
        </Card>
      )}
    </div>
  );
}
