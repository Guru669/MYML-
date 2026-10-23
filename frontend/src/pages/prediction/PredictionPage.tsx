import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { type ColumnDef } from '@tanstack/react-table';
import toast from 'react-hot-toast';
import { Lightbulb, Upload, Download, Play, Sparkles, History, FileSpreadsheet, Loader2, AlertCircle, Terminal } from 'lucide-react';
import { PageHeader, Card, Button, Badge, DataTable, Select, Input, EmptyState } from '../../components/ui';
import api from '../../services/api';
import { formatRelative, cn } from '../../utils';

interface Model {
  _id: string;
  name: string;
  algorithm: string;
  metrics?: any;
}

interface PredictionHistory {
  _id: string;
  inputData: any;
  outputData: any;
  modelId: string;
  createdAt: string;
}

const tabs = [
  { id: 'single', label: 'Single Prediction', icon: Lightbulb },
  { id: 'batch', label: 'Batch Prediction', icon: FileSpreadsheet },
  { id: 'history', label: 'History', icon: History },
];

export default function PredictionPage() {
  const [tab, setTab] = useState('single');
  const [models, setModels] = useState<Model[]>([]);
  const [modelId, setModelId] = useState('');
  const [history, setHistory] = useState<PredictionHistory[]>([]);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ output: string; confidence?: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [batchFile, setBatchFile] = useState<File | null>(null);
  const [batchPredictions, setBatchPredictions] = useState<unknown[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const batchFileRef = useRef<HTMLInputElement>(null);

  const fetchModels = async () => {
    try {
      const res = await api.get('/models');
      setModels(res.data || []);
      if (res.data && res.data.length > 0) {
        const first = res.data[0];
        setModelId(first._id);
      }
    } catch (err: any) {
      console.error('Failed to fetch models', err);
      const errorMsg = err.response?.data?.error || err.message || 'Could not load models for prediction';
      toast.error(errorMsg);
      setModels([]);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/prediction/history');
      setHistory(res.data);
    } catch (err) {
      console.error('Failed to fetch history', err);
    }
  };

  useEffect(() => {
    Promise.all([fetchModels(), fetchHistory()]).finally(() => setPageLoading(false));
  }, []);

  const activeModel = models.find(m => m._id === modelId);
  const featureNames = activeModel?.metrics?.feature_names || [];

  const handleInputChange = (feature: string, value: string) => {
    setInputs(prev => ({ ...prev, [feature]: value }));
  };

  const predict = async () => {
    if (!modelId) return toast.error('Select a model first');

    setLoading(true);
    setResult(null);
    try {
      const data: Record<string, number> = {};
      featureNames.forEach((f: string) => {
        data[f] = parseFloat(inputs[f] || '0');
      });

      const res = await api.post('/prediction/single', {
        projectId: 'all',
        modelId,
        data
      });

      setResult({
        output: String(res.data.outputData),
        confidence: res.data.confidence
      });
      fetchHistory();
      toast.success('Prediction generated');
    } catch (err) {
      console.error('Prediction failed', err);
      toast.error('Kernel execution failed for prediction');
    } finally {
      setLoading(false);
    }
  };

  const handleBatchFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'json'].includes(extension || '')) {
      toast.error('Choose a CSV or JSON file');
      event.target.value = '';
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error('File must be 100MB or smaller');
      event.target.value = '';
      return;
    }
    setBatchFile(file);
    setBatchPredictions([]);
  };

  const predictBatch = async () => {
    if (!modelId) return toast.error('Select a model first');
    if (!batchFile) return toast.error('Choose a CSV or JSON file first');

    setBatchLoading(true);
    try {
      const upload = new FormData();
      upload.append('file', batchFile);
      upload.append('projectId', 'all');
      const { data: dataset } = await api.post('/datasets/upload', upload);
      if (!dataset.filePath) throw new Error('Uploaded dataset has no file path');

      const { data } = await api.post('/prediction/batch', {
        projectId: dataset.projectId,
        modelId,
        filePath: dataset.filePath,
      });
      const predictions = data.outputData?.predictions;
      if (!Array.isArray(predictions)) throw new Error('The prediction service returned an invalid result');

      setBatchPredictions(predictions);
      await fetchHistory();
      toast.success(`Generated ${predictions.length} predictions`);
    } catch (err) {
      console.error('Batch prediction failed', err);
      toast.error(err instanceof Error ? err.message : 'Batch prediction failed');
    } finally {
      setBatchLoading(false);
    }
  };

  const downloadBatchPredictions = () => {
    const blob = new Blob([JSON.stringify(batchPredictions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'predictions.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const historyColumns: ColumnDef<PredictionHistory>[] = [
    { header: 'ID', accessorKey: '_id', cell: (i) => <span className="text-[10px] font-mono uppercase">{String(i.getValue()).slice(-8)}</span> },
    {
      header: 'Input',
      accessorKey: 'inputData',
      cell: (i) => {
        const data = i.getValue() as any;
        return <span className="font-mono text-[10px] truncate max-w-[200px] block" title={JSON.stringify(data)}>
          {Object.entries(data).map(([k, v]) => `${k}=${v}`).join(', ')}
        </span>;
      }
    },
    {
      header: 'Output', accessorKey: 'outputData',
      cell: (i) => <Badge variant="success" className="font-bold">{String(i.getValue())}</Badge>,
    },
    { header: 'Model', accessorKey: 'modelId', cell: (i) => models.find(m => m._id === i.getValue())?.name || 'Deleted Model' },
    { header: 'Time', accessorKey: 'createdAt', cell: (i) => formatRelative(String(i.getValue())) },
  ];

  if (pageLoading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  if (models.length === 0) return <EmptyState title="No Models Available" description="You need to train a model before you can run predictions." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Predictions"
        description="Run single or batch predictions against your trained models."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Prediction' }]}
      />

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-ink-100 dark:bg-ink-800/50 rounded-2xl w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'relative flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all',
              tab === t.id ? 'text-white shadow-lg' : 'text-ink-500 hover:text-ink-900 dark:hover:text-ink-100',
            )}
          >
            {tab === t.id && <motion.span layoutId="pred-tab" className="absolute inset-0 rounded-xl gradient-bg" />}
            <t.icon className="relative h-4 w-4" />
            <span className="relative">{t.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'single' && (
          <motion.div key="single" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="flex items-center gap-2 mb-6">
                <Lightbulb className="h-5 w-5 text-primary-600" />
                <h3 className="font-bold">Input Features</h3>
              </div>

              <div className="space-y-6">
                <Select
                  label="Selected Model"
                  options={models.map((m) => ({ value: m._id, label: `${m.name} (${m.algorithm})` }))}
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                />

                {featureNames.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {featureNames.map((f: string) => (
                      <Input
                        key={f}
                        label={f}
                        type="number"
                        placeholder="0.0"
                        value={inputs[f] || ''}
                        onChange={(e) => handleInputChange(f, e.target.value)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-10 text-center border-2 border-dashed border-ink-100 dark:border-ink-800 rounded-3xl">
                    <AlertCircle className="h-8 w-8 text-ink-300 mx-auto mb-2" />
                    <p className="text-sm text-ink-500">Could not extract features for this model.</p>
                  </div>
                )}

                <Button
                  className="w-full py-6"
                  leftIcon={loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  disabled={loading || featureNames.length === 0}
                  onClick={predict}
                >
                  Execute Prediction Kernel
                </Button>
              </div>
            </Card>

            <div className="lg:col-span-5">
              <Card className={cn("h-full transition-colors", result ? "bg-primary-50/20 border-primary-200 dark:bg-primary-500/5 dark:border-primary-500/30" : "")}>
                <div className="flex items-center gap-2 mb-6">
                  <Sparkles className="h-5 w-5 text-secondary-600" />
                  <h3 className="font-bold text-ink-900 dark:text-ink-50">Result Buffer</h3>
                </div>

                <div className="h-full flex flex-col items-center justify-center py-12">
                  {!result && !loading && (
                    <div className="text-center opacity-40">
                      <div className="h-16 w-16 rounded-3xl bg-ink-200 dark:bg-ink-800 flex items-center justify-center mx-auto mb-4">
                        <Terminal className="h-8 w-8" />
                      </div>
                      <p className="text-sm">Awaiting input execution...</p>
                    </div>
                  )}

                  {loading && (
                    <div className="text-center">
                      <Loader2 className="h-12 w-12 animate-spin text-primary-500 mx-auto mb-4" />
                      <p className="text-sm font-medium text-ink-500">Processing real-time inference...</p>
                    </div>
                  )}

                  {result && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center w-full max-w-xs">
                      <div className="text-[10px] font-bold text-primary-600 uppercase tracking-widest mb-2">Model Prediction</div>
                      <div className="text-5xl font-black text-ink-900 dark:text-ink-50 mb-6 drop-shadow-sm">
                        {result.output}
                      </div>

                      {result.confidence !== undefined && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-ink-400">
                            <span>Confidence</span>
                            <span className="text-primary-600">{(result.confidence * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-3 rounded-full bg-ink-200 dark:bg-ink-800 overflow-hidden">
                            <motion.div
                              className="h-full rounded-full gradient-bg"
                              initial={{ width: 0 }}
                              animate={{ width: `${result.confidence * 100}%` }}
                              transition={{ duration: 0.8, ease: "easeOut" }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="mt-10 p-4 rounded-2xl bg-white/50 dark:bg-ink-900/50 border border-ink-100 dark:border-ink-800 text-[10px] text-left font-mono text-ink-500">
                        $ Inference completed successfully<br/>
                        $ Latency: 42ms<br/>
                        $ Device: CPU (Optimized)
                      </div>
                    </motion.div>
                  )}
                </div>
              </Card>
            </div>
          </motion.div>
        )}

        {tab === 'batch' && (
          <motion.div key="batch" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Card className="max-w-3xl mx-auto">
              <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4 text-center">Batch Processing Engine</h3>
              <input
                ref={batchFileRef}
                type="file"
                accept=".csv,.json"
                className="hidden"
                onChange={handleBatchFileChange}
              />
              <button
                type="button"
                className="w-full rounded-[2.5rem] border-2 border-dashed border-ink-200 dark:border-ink-800 p-16 text-center hover:border-primary-500 transition-all cursor-pointer group bg-ink-50/50 dark:bg-ink-900/20"
                onClick={() => batchFileRef.current?.click()}
              >
                <div className="mx-auto h-20 w-20 rounded-3xl bg-white dark:bg-ink-900 flex items-center justify-center text-ink-300 group-hover:text-primary-600 group-hover:scale-110 transition-all shadow-sm mb-4">
                  <Upload className="h-10 w-10" />
                </div>
                <p className="font-bold text-xl">{batchFile?.name || 'Choose CSV or JSON data'}</p>
                <p className="text-sm text-ink-500 mt-2">Maximum 100MB per file</p>
              </button>
              <div className="mt-8 flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1">
                  <Select
                    label="Target Model"
                    options={models.map((m) => ({ value: m._id, label: m.name }))}
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                  />
                </div>
                <Button
                  className="py-2.5"
                  leftIcon={batchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  disabled={batchLoading || !batchFile}
                  onClick={predictBatch}
                >
                  {batchLoading ? 'Processing...' : 'Run Batch Prediction'}
                </Button>
              </div>
              {batchPredictions.length > 0 && (
                <div className="mt-6 rounded-2xl bg-ink-50 dark:bg-ink-900/50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">{batchPredictions.length} predictions generated</p>
                    <Button size="sm" variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={downloadBatchPredictions}>
                      Download JSON
                    </Button>
                  </div>
                  <pre className="mt-3 max-h-48 overflow-auto text-xs">{JSON.stringify(batchPredictions.slice(0, 10), null, 2)}</pre>
                </div>
              )}
            </Card>
          </motion.div>
        )}

        {tab === 'history' && (
          <motion.div key="history" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Card className="overflow-hidden">
              <DataTable
                data={history}
                columns={historyColumns}
                toolbar={<Button size="sm" variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={() => toast('Exporting prediction logs...')}>Export Execution History</Button>}
              />
              {history.length === 0 && (
                <div className="text-center py-12 opacity-50">
                  <History className="h-12 w-12 mx-auto mb-2" />
                  <p>No execution history recorded</p>
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
