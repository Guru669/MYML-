import { useCallback, useEffect, useMemo, useState } from 'react';
import { Orbit, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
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
  columns: string[];
}

interface TwinScenario {
  _id: string;
  name: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  configuration: {
    kind: 'gaussian_noise' | 'feature_shuffle';
    targetColumn: string;
    featureColumn?: string;
    severity: number;
    seed: number;
    repeats: number;
    assumptions: string[];
  };
  resultSummary?: {
    taskType: string;
    sampleCount: number;
    baselineMetrics: Record<string, number>;
    scenarios: Array<{
      kind: string;
      column?: string;
      severity: number;
      metrics: Record<string, { baseline: number; mean: number; degradation: number }>;
    }>;
    warnings: string[];
  };
  error?: string;
  createdAt: string;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { error?: unknown; detail?: unknown } } }).response;
    if (typeof response?.data?.error === 'string') return response.data.error;
    if (typeof response?.data?.detail === 'string') return response.data.detail;
  }
  return error instanceof Error ? error.message : 'Digital twin operation failed';
}

export default function DigitalTwinPage() {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [datasets, setDatasets] = useState<DatasetOption[]>([]);
  const [scenarios, setScenarios] = useState<TwinScenario[]>([]);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [name, setName] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [kind, setKind] = useState<'gaussian_noise' | 'feature_shuffle'>('feature_shuffle');
  const [featureColumn, setFeatureColumn] = useState('');
  const [severity, setSeverity] = useState(0.1);
  const [seed, setSeed] = useState(42);
  const [repeats, setRepeats] = useState(1);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const selectedDataset = datasets.find(dataset => dataset._id === selectedDatasetId);
  const features = useMemo(
    () => (selectedDataset?.columns || []).filter(column => column !== targetColumn),
    [selectedDataset, targetColumn]
  );
  const hasActiveScenario = scenarios.some(scenario => scenario.status === 'queued' || scenario.status === 'running');

  const loadWorkspace = useCallback(async (showSpinner = true, showError = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [modelResponse, datasetResponse, scenarioResponse] = await Promise.all([
        api.get('/models'),
        api.get('/datasets/project/all'),
        api.get('/digital-twin/scenarios')
      ]);
      const nextModels = Array.isArray(modelResponse.data) ? modelResponse.data : [];
      const nextDatasets = Array.isArray(datasetResponse.data) ? datasetResponse.data : [];
      setModels(nextModels);
      setDatasets(nextDatasets);
      setScenarios(Array.isArray(scenarioResponse.data) ? scenarioResponse.data : []);
      setSelectedModelId(current => current || nextModels[0]?._id || '');
      setSelectedDatasetId(current => current || nextDatasets[0]?._id || '');
    } catch (error) {
      console.error('Failed to load digital twin resources:', error);
      if (showError) toast.error(getErrorMessage(error));
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (selectedDataset?.columns?.length && !selectedDataset.columns.includes(targetColumn)) {
      setTargetColumn(selectedDataset.columns[selectedDataset.columns.length - 1]);
    }
  }, [selectedDataset, targetColumn]);

  useEffect(() => {
    if (features.length === 0) {
      setFeatureColumn(current => current === '' ? current : '');
      return;
    }
    if (!features.includes(featureColumn)) setFeatureColumn(features[0]);
  }, [features, featureColumn]);

  useEffect(() => {
    if (!hasActiveScenario) return;
    const timer = window.setInterval(() => void loadWorkspace(false, false), 2000);
    return () => window.clearInterval(timer);
  }, [hasActiveScenario, loadWorkspace]);

  const runScenario = async () => {
    const fallbackSuffix = ' Shift Simulation';
    const fallbackLabel = kind === 'feature_shuffle'
      ? (featureColumn.trim() || 'Feature')
      : 'Gaussian Noise';
    const fallbackName = `${fallbackLabel.slice(0, 100 - fallbackSuffix.length).trimEnd()}${fallbackSuffix}`;
    const scenarioName = name.trim() || fallbackName;
    if (!selectedModelId || !selectedDatasetId || !targetColumn ||
        (kind === 'feature_shuffle' && !featureColumn)) {
      toast.error('Choose an owned model, dataset, target, and required feature');
      return;
    }
    setRunning(true);
    try {
      await api.post('/digital-twin/scenarios', {
        name: scenarioName,
        modelId: selectedModelId,
        datasetId: selectedDatasetId,
        targetColumn,
        kind,
        featureColumn: kind === 'feature_shuffle' ? featureColumn : undefined,
        severity: Number(severity),
        seed: Number(seed),
        repeats: Number(repeats)
      });
      setName('');
      await loadWorkspace(false);
      toast.success('Model simulation queued');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ML Digital Twin"
        description="Replay deterministic what-if input shifts against an owned model and inspect measured sensitivity."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Digital Twin' }]}
        actions={<Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadWorkspace()}>Refresh</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-primary-500/10 p-3 text-primary-600 dark:text-primary-300"><Orbit className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">Configure a model simulation</h2>
              <p className="text-sm text-ink-500">The result measures predictions on the selected dataset.</p>
            </div>
          </div>
          {loading ? <p className="text-sm text-ink-500">Loading owned models and datasets…</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Scenario name
                <input value={name} onChange={event => setName(event.target.value)} maxLength={100} placeholder="Feature shift sensitivity" className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Model
                <select value={selectedModelId} onChange={event => setSelectedModelId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a model</option>
                  {models.map(model => <option key={model._id} value={model._id}>{model.name} · {model.type || 'unknown task'}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Dataset
                <select value={selectedDatasetId} onChange={event => setSelectedDatasetId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a dataset</option>
                  {datasets.map(dataset => <option key={dataset._id} value={dataset._id}>{dataset.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Target column
                <select value={targetColumn} onChange={event => setTargetColumn(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select target</option>
                  {(selectedDataset?.columns || []).map(column => <option key={column} value={column}>{column}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                What-if input shift
                <select value={kind} onChange={event => setKind(event.target.value as 'gaussian_noise' | 'feature_shuffle')} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="feature_shuffle">Shuffle selected feature values</option>
                  <option value="gaussian_noise">Add Gaussian noise to numeric features</option>
                </select>
              </label>
              {kind === 'feature_shuffle' && (
                <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                  Feature column
                  <select value={featureColumn} onChange={event => setFeatureColumn(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                    <option value="">Select feature</option>
                    {features.map(column => <option key={column} value={column}>{column}</option>)}
                  </select>
                </label>
              )}
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Shift severity ({severity.toFixed(2)})
                <input type="range" min={0.01} max={0.5} step={0.01} value={severity} onChange={event => setSeverity(Number(event.target.value))} className="mt-3 block w-full" />
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Reproducibility seed
                <input type="number" min={0} max={4294967295} value={seed} onChange={event => setSeed(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Repeats (1-3)
                <input type="number" min={1} max={3} value={repeats} onChange={event => setRepeats(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              <div className="flex items-end">
                <Button loading={running} disabled={!models.length || !datasets.length} leftIcon={<Sparkles className="h-4 w-4" />} onClick={() => void runScenario()}>Run simulation</Button>
              </div>
            </div>
          )}
          <div className="mt-5 flex gap-3 rounded-2xl border border-warning-400/30 bg-warning-400/5 p-4 text-sm text-ink-600 dark:text-ink-300">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning-500" />
            <p>This is a model simulation on an existing dataset, not a physical-system digital twin. Results depend on the dataset population and perturbation assumptions and are not independent holdout estimates.</p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Saved simulations</h2>
          {scenarios.length === 0 && <p className="text-sm text-ink-500">No scenarios have been run yet.</p>}
          <div className="space-y-3">
            {scenarios.map(scenario => (
              <article key={scenario._id} className="rounded-xl border border-ink-200 p-4 dark:border-ink-700">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium">{scenario.name}</h3>
                    <p className="text-xs text-ink-500">{scenario.configuration.kind.replace(/_/g, ' ')} · target {scenario.configuration.targetColumn} · {new Date(scenario.createdAt).toLocaleString()}</p>
                  </div>
                  <span className="rounded-lg bg-ink-100 px-2 py-1 text-xs dark:bg-ink-800">{scenario.status}</span>
                </div>
                {scenario.resultSummary && (
                  <div className="mt-3 space-y-1 text-xs text-ink-500">
                    <p>{scenario.resultSummary.taskType} · {scenario.resultSummary.sampleCount} measured rows · baseline {Object.entries(scenario.resultSummary.baselineMetrics).map(([metric, value]) => `${metric} ${value.toFixed(3)}`).join(', ')}</p>
                    {scenario.resultSummary.scenarios.map((result, index) => (
                      <p key={`${result.kind}-${index}`}>
                        {result.kind.replace(/_/g, ' ')}{result.column ? ` · ${result.column}` : ''}: {Object.entries(result.metrics).map(([metric, values]) => `${metric} degradation ${values.degradation.toFixed(3)}`).join(', ')}
                      </p>
                    ))}
                    <p>Seed {scenario.configuration.seed} · {scenario.configuration.repeats} repeat(s)</p>
                    {scenario.resultSummary.warnings.map(warning => <p key={warning} className="text-warning-600">{warning}</p>)}
                  </div>
                )}
                {scenario.error && <p className="mt-2 text-xs text-danger-500">{scenario.error}</p>}
              </article>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
