import { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, Scale } from 'lucide-react';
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

type MetricValue = number | number[] | null;

interface FairnessGroup {
  group: string;
  count: number;
  suppressed: boolean;
  metrics: Record<string, MetricValue> | null;
}

interface FairnessSnapshot {
  groups: FairnessGroup[];
  disparities: Record<string, number | null>;
}

interface FairnessReport {
  _id: string;
  modelId: string;
  datasetId: string;
  targetColumn: string;
  groupColumn: string;
  configuration: { minGroupSize: number; positiveLabel?: string; threshold?: number };
  results: {
    taskType: 'classification' | 'regression';
    sampleCount: number;
    excludedMissingTargetCount: number;
    minGroupSize: number;
    before: FairnessSnapshot;
    after: FairnessSnapshot | null;
    warnings: string[];
  };
  createdAt: string;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { error?: unknown; detail?: unknown } } }).response;
    const serverMessage = typeof response?.data?.error === 'string'
      ? response.data.error
      : typeof response?.data?.detail === 'string'
        ? response.data.detail
        : null;
    const genericTransportMessage = serverMessage
      ? /^(request failed|network error|service unavailable)$/i.test(serverMessage.trim())
        || /^request failed with status code 503$/i.test(serverMessage.trim())
      : false;

    if (serverMessage && !(response?.status === 503 && genericTransportMessage)) return serverMessage;
    if (response?.status === 503) {
      return 'The ML service is unavailable or still starting. Wait a few seconds, then try again.';
    }
  }
  return error instanceof Error ? error.message : 'Fairness evaluation failed';
}

function formatMetric(value: MetricValue): string {
  if (Array.isArray(value)) return value.map(item => item.toFixed(3)).join(' – ');
  if (typeof value === 'number') return value.toFixed(3);
  return '—';
}

function GroupResults({ snapshot, title }: { snapshot: FairnessSnapshot; title: string }) {
  const metricNames = snapshot.groups.find(group => group.metrics)?.metrics
    ? Object.keys(snapshot.groups.find(group => group.metrics)!.metrics!)
    : [];
  return (
    <section className="rounded-2xl border border-ink-200 p-4 dark:border-ink-700">
      <h3 className="mb-3 text-sm font-semibold text-ink-900 dark:text-ink-50">{title}</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="text-xs uppercase text-ink-500">
            <tr>
              <th className="px-3 py-2">Group</th>
              <th className="px-3 py-2">Rows</th>
              {metricNames.map(metric => <th key={metric} className="px-3 py-2">{metric.replace(/[A-Z]/g, letter => ` ${letter}`)}</th>)}
            </tr>
          </thead>
          <tbody>
            {snapshot.groups.map(group => (
              <tr key={group.group} className="border-t border-ink-200 dark:border-ink-700">
                <td className="px-3 py-2 font-medium">{group.group}</td>
                <td className="px-3 py-2">{group.count}</td>
                {group.suppressed
                  ? <td colSpan={Math.max(metricNames.length, 1)} className="px-3 py-2 text-warning-600">Metrics suppressed below minimum group size</td>
                  : metricNames.map(metric => <td key={metric} className="px-3 py-2">{formatMetric(group.metrics?.[metric] ?? null)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {Object.entries(snapshot.disparities).map(([metric, value]) => (
          <span key={metric} className="rounded-lg bg-ink-100 px-3 py-2 text-xs dark:bg-ink-800">
            {metric.replace(/[A-Z]/g, letter => ` ${letter}`)}: {typeof value === 'number' ? value.toFixed(3) : 'not estimable'}
          </span>
        ))}
      </div>
    </section>
  );
}

export default function FairnessPage() {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [datasets, setDatasets] = useState<DatasetOption[]>([]);
  const [history, setHistory] = useState<FairnessReport[]>([]);
  const [modelId, setModelId] = useState('');
  const [datasetId, setDatasetId] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [groupColumn, setGroupColumn] = useState('');
  const [minGroupSize, setMinGroupSize] = useState(5);
  const [positiveLabel, setPositiveLabel] = useState('');
  const [compareThreshold, setCompareThreshold] = useState(false);
  const [threshold, setThreshold] = useState(0.5);
  const [selectedReport, setSelectedReport] = useState<FairnessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);

  const dataset = datasets.find(item => item._id === datasetId);
  const model = models.find(item => item._id === modelId);
  const isClassification = model?.type?.toLowerCase().includes('class') ?? false;
  const availableGroups = (dataset?.columns || []).filter(column => column !== targetColumn);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [modelResponse, datasetResponse, reportResponse] = await Promise.all([
        api.get('/models'),
        api.get('/datasets/project/all'),
        api.get('/fairness')
      ]);
      const nextModels = Array.isArray(modelResponse.data) ? modelResponse.data : [];
      const nextDatasets = Array.isArray(datasetResponse.data) ? datasetResponse.data : [];
      setModels(nextModels);
      setDatasets(nextDatasets);
      setHistory(Array.isArray(reportResponse.data) ? reportResponse.data : []);
      setModelId(current => current || nextModels[0]?._id || '');
      setDatasetId(current => current || nextDatasets[0]?._id || '');
    } catch (error) {
      console.error('Failed to load Fairness Lab:', error);
      toast.error('Could not load models, datasets, or fairness reports');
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

  useEffect(() => {
    if (availableGroups.length && !availableGroups.includes(groupColumn)) {
      setGroupColumn(availableGroups[0]);
    }
  }, [availableGroups, groupColumn]);

  const evaluate = async () => {
    if (!modelId || !datasetId || !targetColumn || !groupColumn) {
      toast.error('Select a model, dataset, target, and group column');
      return;
    }
    setEvaluating(true);
    try {
      const response = await api.post('/fairness/evaluate', {
        modelId,
        datasetId,
        targetColumn,
        groupColumn,
        minGroupSize: Number(minGroupSize),
        ...(isClassification && positiveLabel.trim() ? { positiveLabel: positiveLabel.trim() } : {}),
        ...(isClassification && compareThreshold ? { threshold: Number(threshold) } : {})
      });
      setSelectedReport(response.data);
      const reportResponse = await api.get('/fairness');
      setHistory(Array.isArray(reportResponse.data) ? reportResponse.data : []);
      toast.success('Fairness report saved');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setEvaluating(false);
    }
  };

  const openReport = async (id: string) => {
    try {
      const response = await api.get(`/fairness/${id}`);
      setSelectedReport(response.data);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fairness & Bias Lab"
        description="Inspect measured outcomes across groups, including group sizes, confidence intervals, and explicit limitations."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Fairness & Bias' }]}
        actions={<Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadWorkspace()}>Refresh</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-secondary-500/10 p-3 text-secondary-600 dark:text-secondary-300"><Scale className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">Evaluation setup</h2>
              <p className="text-sm text-ink-500 dark:text-ink-400">Choose an owned model and dataset; no model settings are changed.</p>
            </div>
          </div>
          {loading ? <p className="text-sm text-ink-500">Loading resources…</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Model
                <select value={modelId} onChange={event => setModelId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a model</option>
                  {models.map(item => <option key={item._id} value={item._id}>{item.name} · {item.type || 'unknown task'}</option>)}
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
                  <option value="">Select target</option>
                  {(dataset?.columns || []).map(column => <option key={column} value={column}>{column}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Group / sensitive attribute
                <select value={groupColumn} onChange={event => setGroupColumn(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select group</option>
                  {availableGroups.map(column => <option key={column} value={column}>{column}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Minimum group size (5-100)
                <input type="number" min={5} max={100} value={minGroupSize} onChange={event => setMinGroupSize(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
              </label>
              {isClassification && (
                <>
                  <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                    Positive label (optional)
                    <input value={positiveLabel} onChange={event => setPositiveLabel(event.target.value)} maxLength={80} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" placeholder="Defaults to the highest class" />
                  </label>
                  <div className="space-y-2 md:col-span-2">
                    <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-300">
                      <input type="checkbox" checked={compareThreshold} onChange={event => setCompareThreshold(event.target.checked)} />
                      Compare a candidate classification threshold (what-if only)
                    </label>
                    {compareThreshold && (
                      <label className="block text-sm font-medium text-ink-700 dark:text-ink-300">
                        Candidate threshold (0-1)
                        <input type="number" min={0} max={1} step={0.01} value={threshold} onChange={event => setThreshold(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
                      </label>
                    )}
                  </div>
                </>
              )}
              <div className="md:col-span-2">
                <Button loading={evaluating} disabled={!models.length || !datasets.length} leftIcon={<Scale className="h-4 w-4" />} onClick={() => void evaluate()}>
                  Evaluate group outcomes
                </Button>
              </div>
            </div>
          )}
          <div className="mt-5 flex gap-3 rounded-2xl border border-warning-400/30 bg-warning-400/5 p-4 text-sm text-ink-600 dark:text-ink-300">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning-500" />
            <p>Binary classification and regression are supported. These are descriptive statistics, not a legal compliance or causal fairness determination. Candidate thresholds are not deployed automatically.</p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Saved reports</h2>
          {history.length === 0 && <p className="text-sm text-ink-500">No fairness reports yet.</p>}
          <ul className="max-h-96 space-y-2 overflow-auto">
            {history.map(report => (
              <li key={report._id}>
                <button type="button" onClick={() => void openReport(report._id)} className="w-full rounded-xl border border-ink-200 p-3 text-left hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/50">
                  <span className="block text-sm font-medium">{report.groupColumn} by {report.targetColumn}</span>
                  <span className="text-xs text-ink-500">{new Date(report.createdAt).toLocaleString()}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {selectedReport && (
        <Card>
          <h2 className="font-semibold text-ink-900 dark:text-ink-50">Measured group outcomes</h2>
          <p className="mb-4 text-sm text-ink-500">
            {selectedReport.results.taskType} · {selectedReport.results.sampleCount} labeled rows · group by {selectedReport.groupColumn}
            {selectedReport.results.excludedMissingTargetCount > 0 && ` · ${selectedReport.results.excludedMissingTargetCount} missing targets excluded`}
          </p>
          <div className={`grid gap-4 ${selectedReport.results.after ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
            <GroupResults snapshot={selectedReport.results.before} title="Before (model's current decisions)" />
            {selectedReport.results.after && <GroupResults snapshot={selectedReport.results.after} title="After (candidate threshold only)" />}
          </div>
          {selectedReport.results.warnings.map(warning => <p key={warning} className="mt-3 text-xs text-warning-600 dark:text-warning-300">{warning}</p>)}
        </Card>
      )}
    </div>
  );
}
