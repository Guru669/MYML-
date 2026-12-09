import { useEffect, useState } from 'react';
import { Download, FlaskConical, RefreshCw, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Card, PageHeader } from '../../components/ui';
import api from '../../services/api';

interface DatasetOption {
  _id: string;
  name: string;
  rowCount?: number;
}

interface SyntheticRun {
  _id: string;
  sourceDatasetId: string;
  operation: 'analysis' | 'generation';
  configuration: { rowCount?: number; seed?: number; method?: string };
  summary: {
    columns?: Array<Record<string, unknown> & { name?: string }>;
    distributionMetrics?: Record<string, Record<string, unknown>>;
    limitations?: string[];
    [key: string]: unknown;
  };
  columns: string[];
  rows?: Array<Record<string, unknown>>;
  rowCount: number;
  createdAt: string;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { error?: unknown } } }).response;
    if (typeof response?.data?.error === 'string') return response.data.error;
  }
  return error instanceof Error ? error.message : fallback;
}

export default function SyntheticDataPage() {
  const [datasets, setDatasets] = useState<DatasetOption[]>([]);
  const [runs, setRuns] = useState<SyntheticRun[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [selectedRun, setSelectedRun] = useState<SyntheticRun | null>(null);
  const [rowCount, setRowCount] = useState(100);
  const [seed, setSeed] = useState(42);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [datasetResponse, runResponse] = await Promise.all([
        api.get('/datasets/project/all'),
        api.get('/synthetic-data')
      ]);
      const availableDatasets = Array.isArray(datasetResponse.data) ? datasetResponse.data : [];
      setDatasets(availableDatasets);
      setRuns(Array.isArray(runResponse.data) ? runResponse.data : []);
      setSelectedDatasetId(current => current || availableDatasets[0]?._id || '');
    } catch (error) {
      console.error('Failed to load Synthetic Data Lab:', error);
      toast.error('Could not load datasets and synthetic data history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  const refreshRuns = async () => {
    const response = await api.get('/synthetic-data');
    setRuns(Array.isArray(response.data) ? response.data : []);
  };

  const runOperation = async (operation: 'analyze' | 'generate') => {
    if (!selectedDatasetId) {
      toast.error('Select a dataset first');
      return;
    }
    setWorking(true);
    try {
      const response = operation === 'analyze'
        ? await api.post('/synthetic-data/analyze', { datasetId: selectedDatasetId })
        : await api.post('/synthetic-data/generate', {
          datasetId: selectedDatasetId,
          rowCount: Number(rowCount),
          seed: Number(seed)
        });
      setSelectedRun(response.data);
      await refreshRuns();
      toast.success(operation === 'analyze' ? 'Dataset profile saved' : 'Synthetic dataset generated');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Synthetic data operation failed'));
    } finally {
      setWorking(false);
    }
  };

  const openRun = async (runId: string) => {
    try {
      const response = await api.get(`/synthetic-data/${runId}`);
      setSelectedRun(response.data);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Could not load this run'));
    }
  };

  const download = async (format: 'csv' | 'xlsx') => {
    if (!selectedRun || selectedRun.operation !== 'generation') return;
    setExporting(true);
    try {
      const response = await api.get(`/synthetic-data/${selectedRun._id}/export.${format}`, {
        responseType: 'blob'
      });
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `synthetic-data-${selectedRun._id}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Synthetic dataset export failed:', error);
      toast.error(`Could not export ${format.toUpperCase()} data`);
    } finally {
      setExporting(false);
    }
  };

  const profileColumns = selectedRun?.summary.columns || [];
  const previewRows = selectedRun?.rows?.slice(0, 12) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Synthetic Data Lab"
        description="Profile a real dataset, generate bounded synthetic samples, inspect distribution differences, and export your results."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Synthetic Data' }]}
        actions={
          <Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadWorkspace()}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-primary-500/10 p-3 text-primary-600 dark:text-primary-300">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">Configure a run</h2>
              <p className="text-sm text-ink-500 dark:text-ink-400">Choose an owned dataset and a reproducible seed.</p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-sm font-medium text-ink-700 dark:text-ink-300 md:col-span-3">
              Source dataset
              <select
                className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 text-sm dark:border-ink-700 dark:bg-ink-900/60"
                value={selectedDatasetId}
                onChange={event => setSelectedDatasetId(event.target.value)}
                disabled={loading || datasets.length === 0}
              >
                {datasets.length === 0 && <option value="">No datasets available</option>}
                {datasets.map(dataset => (
                  <option key={dataset._id} value={dataset._id}>
                    {dataset.name}{dataset.rowCount ? ` (${dataset.rowCount} rows)` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
              Synthetic rows (1-500)
              <input
                type="number"
                min={1}
                max={500}
                value={rowCount}
                onChange={event => setRowCount(Number(event.target.value))}
                className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 text-sm dark:border-ink-700 dark:bg-ink-900/60"
              />
            </label>
            <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
              Random seed
              <input
                type="number"
                min={0}
                max={4294967295}
                value={seed}
                onChange={event => setSeed(Number(event.target.value))}
                className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 text-sm dark:border-ink-700 dark:bg-ink-900/60"
              />
            </label>
            <div className="flex items-end gap-2">
              <Button
                variant="outline"
                className="w-full"
                loading={working}
                disabled={!selectedDatasetId}
                leftIcon={<FlaskConical className="h-4 w-4" />}
                onClick={() => void runOperation('analyze')}
              >
                Analyze
              </Button>
              <Button
                className="w-full"
                loading={working}
                disabled={!selectedDatasetId || rowCount < 1 || rowCount > 500}
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => void runOperation('generate')}
              >
                Generate
              </Button>
            </div>
          </div>
          <div className="mt-5 rounded-2xl border border-warning-400/30 bg-warning-400/5 p-4 text-sm text-ink-600 dark:text-ink-300">
            Generated values are sampled independently by column. Relationships are not preserved, and this method is
            <strong> not differentially private</strong>. Review the results before sharing; high-cardinality and long-text columns are rejected.
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Saved runs</h2>
          {loading && <p className="text-sm text-ink-500">Loading…</p>}
          {!loading && runs.length === 0 && <p className="text-sm text-ink-500">No Synthetic Data Lab runs yet.</p>}
          <ul className="max-h-72 space-y-2 overflow-auto">
            {runs.map(run => (
              <li key={run._id}>
                <button
                  type="button"
                  onClick={() => void openRun(run._id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    selectedRun?._id === run._id
                      ? 'border-primary-500 bg-primary-500/5'
                      : 'border-ink-200 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/50'
                  }`}
                >
                  <span className="block text-sm font-medium capitalize text-ink-900 dark:text-ink-50">{run.operation}</span>
                  <span className="text-xs text-ink-500">{run.rowCount} rows · {new Date(run.createdAt).toLocaleString()}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {selectedRun && (
        <Card>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">
                {selectedRun.operation === 'analysis' ? 'Source profile' : 'Generated sample'}
              </h2>
              <p className="text-sm text-ink-500">
                {selectedRun.rowCount} rows · {selectedRun.columns.length} columns · seed {selectedRun.configuration.seed ?? '—'}
              </p>
            </div>
            {selectedRun.operation === 'generation' && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" loading={exporting} leftIcon={<Download className="h-4 w-4" />} onClick={() => void download('csv')}>
                  CSV
                </Button>
                <Button size="sm" variant="outline" loading={exporting} leftIcon={<Download className="h-4 w-4" />} onClick={() => void download('xlsx')}>
                  Excel
                </Button>
              </div>
            )}
          </div>

          {selectedRun.operation === 'analysis' ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase text-ink-500">
                  <tr>{['Column', 'Type', 'Missing', 'Unique', 'Statistics'].map(label => <th key={label} className="px-3 py-2">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {profileColumns.map((column, index) => (
                    <tr key={`${column.name}-${index}`} className="border-t border-ink-200 dark:border-ink-700">
                      <td className="px-3 py-2 font-medium">{column.name || 'Column'}</td>
                      <td className="px-3 py-2">{String(column.dtype || 'unknown')}</td>
                      <td className="px-3 py-2">{String(column.missingCount ?? 0)}</td>
                      <td className="px-3 py-2">{String(column.uniqueCount ?? 0)}</td>
                      <td className="px-3 py-2">{column.statistics ? JSON.stringify(column.statistics) : 'Categorical'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase text-ink-500">
                  <tr>{selectedRun.columns.map(column => <th key={column} className="px-3 py-2">{column}</th>)}</tr>
                </thead>
                <tbody>
                  {previewRows.map((row, index) => (
                    <tr key={index} className="border-t border-ink-200 dark:border-ink-700">
                      {selectedRun.columns.map(column => <td key={column} className="px-3 py-2">{String(row[column] ?? '')}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              {selectedRun.summary.distributionMetrics && (
                <div className="mt-5">
                  <h3 className="mb-2 text-sm font-semibold">Distribution comparison</h3>
                  <pre className="max-h-56 overflow-auto rounded-xl bg-ink-50 p-3 text-xs dark:bg-ink-900">
                    {JSON.stringify(selectedRun.summary.distributionMetrics, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
          {selectedRun.summary.limitations?.map(limitation => (
            <p key={limitation} className="mt-3 text-xs text-ink-500">{limitation}</p>
          ))}
        </Card>
      )}
    </div>
  );
}
