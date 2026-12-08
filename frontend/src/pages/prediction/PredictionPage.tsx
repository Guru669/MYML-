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
  version?: number;
  metrics?: {
    raw_feature_names?: string[];
    feature_names?: string[];
    feature_columns?: string[];
    feature_schema?: Record<string, string>;
    [key: string]: any;
  };
}

interface PredictionHistory {
  _id: string;
  inputData: any;
  outputData: any;
  confidence?: number;
  latencyMs?: number;
  modelVersion?: number;
  modelId: string;
  createdAt: string;
}

interface SingleResult {
  output: string;
  confidence?: number;
  probabilities?: Record<string, number>;
  latencyMs?: number;
  modelVersion?: number;
  taskType?: string;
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
  const [result, setResult] = useState<SingleResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [batchFile, setBatchFile] = useState<File | null>(null);
  const [batchPredictions, setBatchPredictions] = useState<any[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const batchFileRef = useRef<HTMLInputElement>(null);

  const fetchModels = async () => {
    try {
      const res = await api.get('/models');
      const loadedModels: Model[] = res.data || [];
      setModels(loadedModels);
      if (loadedModels.length > 0) {
        setModelId(loadedModels[0]._id);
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
      setHistory(res.data || []);
    } catch (err) {
      console.error('Failed to fetch history', err);
    }
  };

  useEffect(() => {
    Promise.all([fetchModels(), fetchHistory()]).finally(() => setPageLoading(false));
  }, []);

  useEffect(() => {
    setInputs({});
    setResult(null);
  }, [modelId]);

  const activeModel = models.find(m => m._id === modelId);
  const featureNames = activeModel?.metrics?.raw_feature_names ||
                       activeModel?.metrics?.feature_names ||
                       activeModel?.metrics?.feature_columns || [];
  const featureSchema = activeModel?.metrics?.feature_schema || {};

  const handleInputChange = (feature: string, value: string) => {
    setInputs(prev => ({ ...prev, [feature]: value }));
  };

  const predict = async () => {
    if (!modelId) return toast.error('Select a model first');
    if (featureNames.length === 0) return toast.error('Model schema features are missing. Please retrain this model.');

    setLoading(true);
    setResult(null);
    try {
      const data: Record<string, string | number> = {};
      featureNames.forEach((f: string) => {
        const val = inputs[f] !== undefined ? inputs[f] : '';
        const schemaType = featureSchema[f] || '';
        if (schemaType.includes('int') || schemaType.includes('float') || !isNaN(Number(val)) && val.trim() !== '') {
          data[f] = Number(val);
        } else {
          data[f] = val;
        }
      });

      const res = await api.post('/prediction/single', {
        projectId: 'all',
        modelId,
        data
      });

      setResult({
        output: String(res.data.outputData),
        confidence: res.data.confidence,
        probabilities: res.data.probabilities,
        latencyMs: res.data.latencyMs,
        modelVersion: res.data.modelVersion || activeModel?.version || 1,
        taskType: res.data.taskType
      });
      fetchHistory();
      toast.success('Prediction kernel executed successfully');
    } catch (err: any) {
      console.error('Prediction failed', err);
      const msg = err.response?.data?.error || err.message || 'Kernel execution failed for prediction';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'csv') {
      toast.error('Choose a CSV file for batch prediction');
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
    if (!batchFile) return toast.error('Choose a CSV file first');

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
      toast.success(`Generated ${predictions.length} real predictions`);
    } catch (err: any) {
      console.error('Batch prediction failed', err);
      const msg = err.response?.data?.error || err.message || 'Batch prediction failed';
      toast.error(msg);
    } finally {
      setBatchLoading(false);
    }
  };

  const downloadBatchPredictions = () => {
    if (batchPredictions.length === 0) return;
    const csvContent = 'Row,Prediction\n' + batchPredictions.map((p, idx) => `${idx + 1},"${p}"`).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `batch_predictions_model_${modelId.slice(-6)}.csv`;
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
          {data && typeof data === 'object' ? Object.entries(data).map(([k, v]) => `${k}=${v}`).join(', ') : String(data)}
        </span>;
      }
    },
    {
      header: 'Output', accessorKey: 'outputData',
      cell: (i) => <Badge variant="success" className="font-bold">{String(i.getValue())}</Badge>,
    },
    { header: 'Model', accessorKey: 'modelId', cell: (i) => models.find(m => m._id === i.getValue())?.name || 'Saved Model' },
    { header: 'Time', accessorKey: 'createdAt', cell: (i) => formatRelative(String(i.getValue())) },
  ];

  if (pageLoading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  if (models.length === 0) return <EmptyState title="No Models Available" description="You need to train a model before you can run predictions." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Predictions"
        description="Run single or batch predictions using your actual saved model pipelines."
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
                        type="text"
                        placeholder="Enter value"
                        value={inputs[f] || ''}
                        onChange={(e) => handleInputChange(f, e.target.value)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-10 text-center border-2 border-dashed border-ink-100 dark:border-ink-800 rounded-3xl">
                    <AlertCircle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-ink-700 dark:text-ink-200">Could not extract feature schema for this model.</p>
                    <p className="text-xs text-ink-400 mt-1">Please retrain this model from the Training page to generate its feature schema.</p>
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
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center w-full max-w-xs min-w-0">
                      <div className="text-[10px] font-bold text-primary-600 uppercase tracking-widest mb-2">Model Prediction</div>
                      <div className="max-w-full break-words [overflow-wrap:anywhere] text-3xl sm:text-4xl leading-tight font-black text-ink-900 dark:text-ink-50 mb-6 drop-shadow-sm">
                        {result.output}
                      </div>

                      {result.confidence !== undefined && (
                        <div className="space-y-2 mb-6">
                          <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-ink-400">
                            <span>Predicted Class Probability</span>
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

                      {result.probabilities && (
                        <div className="text-left mb-6 space-y-1 bg-ink-50 dark:bg-ink-800/50 p-3 rounded-xl border border-ink-100 dark:border-ink-700">
                          <p className="text-[10px] font-bold text-ink-400 uppercase mb-1">Class Probabilities</p>
                          {Object.entries(result.probabilities).map(([cls, prob]) => (
                            <div key={cls} className="flex justify-between text-xs font-mono">
                              <span className="truncate max-w-[140px]">{cls}</span>
                              <span className="font-bold">{(prob * 100).toFixed(1)}%</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-6 p-4 rounded-2xl bg-white/50 dark:bg-ink-900/50 border border-ink-100 dark:border-ink-800 text-[10px] text-left font-mono text-ink-500">
                        $ Inference completed successfully<br/>
                        $ Model Version: v{result.modelVersion || 1}<br/>
                        $ Model ID: {modelId.slice(-8)}<br/>
                        {result.latencyMs !== undefined && <>$ Latency: {result.latencyMs}ms<br/></>}
                        $ Status: Active Model Artifact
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
                accept=".csv"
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
                <p className="font-bold text-xl">{batchFile?.name || 'Choose CSV input data'}</p>
                <p className="text-sm text-ink-500 mt-2">Maximum 100MB per file</p>
              </button>

              <div className="mt-6 space-y-4">
                <Select
                  label="Target Model"
                  options={models.map((m) => ({ value: m._id, label: `${m.name} (${m.algorithm})` }))}
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                />

                <Button
                  className="w-full py-5"
                  disabled={!batchFile || batchLoading}
                  leftIcon={batchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  onClick={predictBatch}
                >
                  {batchLoading ? 'Processing Batch Inference...' : 'Run Batch Prediction'}
                </Button>

                {batchPredictions.length > 0 && (
                  <div className="mt-6 p-4 rounded-2xl bg-success-500/10 border border-success-500/20">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-success-700 dark:text-success-300">
                        Generated {batchPredictions.length} actual model predictions
                      </p>
                      <Button size="sm" variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={downloadBatchPredictions}>
                        Download CSV
                      </Button>
                    </div>
                    <div className="mt-3 max-h-48 overflow-auto rounded-xl bg-white dark:bg-ink-900 p-3 font-mono text-xs border border-ink-100 dark:border-ink-800">
                      <div className="font-bold border-b pb-1 mb-1 text-ink-400">Preview (First 10 rows):</div>
                      {batchPredictions.slice(0, 10).map((p, idx) => (
                        <div key={idx} className="py-0.5">Row {idx + 1}: <span className="text-primary-600 font-bold">{String(p)}</span></div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        )}

        {tab === 'history' && (
          <motion.div key="history" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Card>
              <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Prediction Execution History</h3>
              {history.length > 0 ? (
                <DataTable data={history} columns={historyColumns} />
              ) : (
                <EmptyState title="No Predictions Yet" description="Execute single or batch predictions to build execution logs." />
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
