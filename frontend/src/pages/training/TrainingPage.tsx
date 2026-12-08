import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  BrainCircuit, Play, Database, Cpu,
  Terminal, CheckCircle2, Loader2, Info, ChevronRight, Activity, Sparkles
} from 'lucide-react';
import { PageHeader, Card, Button, Select, Badge, LineChartCard } from '../../components/ui';
import api from '../../services/api';
import { socketService } from '../../services/socket';
import { cn } from '../../utils';

const STEP_SEQUENCES = {
  supervised: ["load_dataset", "validate_target", "encode_features", "split_data", "fit_model", "predict", "compute_metrics"],
  clustering: ["load_dataset", "prepare_features", "fit_predict", "compute_metrics"],
};

const STEP_LABELS: Record<string, string> = {
  load_dataset: "Load Dataset",
  validate_target: "Validate Target",
  encode_features: "Encode Categorical Features",
  split_data: "Train-Test Split",
  fit_model: "Fit Model",
  predict: "Predict on Test Set",
  compute_metrics: "Compute Metrics",
  prepare_features: "Prepare Features",
  fit_predict: "Fit & Predict Labels"
};

export default function TrainingPage() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [dataset, setDataset] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [algoMetadata, setAlgoMetadata] = useState<Record<string, any>>({});
  const [algo, setAlgo] = useState('logistic_regression');
  const [parameters] = useState<Record<string, any>>({ encoding_strategy: 'onehot' });

  const [recommendation, setRecommendation] = useState<{ recommended_algorithm?: string; reason?: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [problemType, setProblemType] = useState<'regression' | 'classification' | 'clustering' | null>(null);
  const [sanityChecks, setSanityChecks] = useState<{ warnings: any[]; blocking: boolean } | null>(null);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [selectedAlgorithms, setSelectedAlgorithms] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [comparisonResults, setComparisonResults] = useState<any[] | null>(null);

  const [status, setStatus] = useState<'idle' | 'training' | 'completed' | 'failed'>('idle');
  const [stepStatus, setStepStatus] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<string[]>([]);
  const [curveData, setCurveData] = useState<any[]>([]);
  const [curveUnavailable, setCurveUnavailable] = useState<string | null>(null);

  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      // Fetch datasets
      try {
        const dsRes = await api.get('/datasets/project/all');
        setDatasets(dsRes.data);
        if (dsRes.data.length > 0) {
          const firstDs = dsRes.data[0];
          setDataset(firstDs._id);
          if (firstDs.columns?.length > 0) setTargetColumn(firstDs.columns[0]);
        }
      } catch (err) {
        console.error('Failed to fetch datasets', err);
        toast.error('Could not load datasets');
      }

      // Fetch algorithms
      try {
        const algoRes = await api.get('/training/algorithms');
        setAlgoMetadata(algoRes.data);
      } catch (err) {
        console.error('Failed to fetch algorithms', err);
        toast.error('Could not load algorithm metadata');
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    socketService.on('training:step', ({ step, status, detail }) => {
      setStepStatus(prev => ({ ...prev, [step]: status }));
      if (status === 'completed' && detail) {
        setLogs(prev => [...prev, `[${step.toUpperCase()}] ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`]);
      } else if (status === 'running') {
         setLogs(prev => [...prev, `[INFO] Starting ${STEP_LABELS[step] || step}...`]);
      }

      if (step === 'training_curve') {
        if (status === 'progress') {
          setCurveData(prev => [...prev, {
            iteration: detail.iteration,
            train: detail.train_metric,
            val: detail.val_metric,
            name: detail.metric_name
          }]);
        } else if (status === 'unavailable') {
          setCurveUnavailable(detail.reason);
        }
      }
    });

    socketService.on('training_completed', () => {
      setStatus('completed');
      toast.success('Training job finished successfully');
    });

    socketService.on('training_failed', ({ error }) => {
      setStatus('failed');
      setLogs(prev => [...prev, `[ERROR] ${error}`]);
      toast.error(`Training failed: ${error}`);
    });

    return () => {
      socketService.off('training:step');
      socketService.off('training_completed');
      socketService.off('training_failed');
    };
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  useEffect(() => {
    if (!dataset) return;
    const analyze = async () => {
      setAnalyzing(true);
      try {
        const res = await api.post('/training/analyze', {
          datasetId: dataset,
          targetColumn: targetColumn || undefined
        });
        if (res.data?.recommended_algorithm) {
          setRecommendation({
            recommended_algorithm: res.data.recommended_algorithm,
            reason: res.data.reason
          });
          if (res.data.recommended_algorithm) {
            setAlgo(res.data.recommended_algorithm);
          }
        }
        // Capture problem type from analysis
        if (res.data?.analysis?.suggested_task_type) {
          setProblemType(res.data.analysis.suggested_task_type);
        }
        // Capture sanity checks
        if (res.data?.sanity_checks) {
          setSanityChecks(res.data.sanity_checks);
        }
      } catch (err) {
        console.warn('Dataset auto-analysis fallback:', err);
      } finally {
        setAnalyzing(false);
      }
    };
    analyze();
  }, [dataset, targetColumn]);

  const handleDatasetChange = (datasetId: string) => {
    setDataset(datasetId);
    const selected = datasets.find(d => d._id === datasetId);
    if (selected?.columns?.length > 0) setTargetColumn(selected.columns[0]);
  };

  const startTraining = async () => {
    if (!dataset) return toast.error('Select a dataset first');
    if (sanityChecks?.blocking) return toast.error('Cannot train: dataset has critical issues');

    setStatus('training');
    setStepStatus({});
    setCurveData([]);
    setCurveUnavailable(null);
    setComparisonResults(null);
    setLogs(['[SYSTEM] Initializing training pipeline...']);

    try {
      const selectedDataset = datasets.find(d => d._id === dataset);
      const res = await api.post('/training/start', {
        projectId: selectedDataset.projectId,
        datasetId: dataset,
        config: {
          algorithm: algo,
          targetColumn,
          parameters,
          testSize: 0.2,
          modelName: `Model_${algo}_${Date.now()}`
        }
      });
      setLogs(prev => [...prev, `[SYSTEM] Training run created: ${res.data._id}`]);
    } catch (err: any) {
      setStatus('failed');
      const msg = err.response?.data?.error || 'Failed to start training';
      setLogs(prev => [...prev, `[ERROR] ${msg}`]);
      toast.error(msg);
    }
  };

  const startComparison = async () => {
    if (!dataset) return toast.error('Select a dataset first');
    if (selectedAlgorithms.length === 0) return toast.error('Select at least one algorithm to compare');
    if (sanityChecks?.blocking) return toast.error('Cannot compare: dataset has critical issues');

    setComparing(true);
    setComparisonResults(null);
    setLogs(['[SYSTEM] Starting algorithm comparison...']);

    try {
      const selectedDataset = datasets.find(d => d._id === dataset);
      const res = await api.post('/training/compare', {
        file_path: selectedDataset.filePath,
        algorithms: selectedAlgorithms,
        targetColumn,
        testSize: 0.2
      });
      setComparisonResults(res.data.results);
      setLogs(prev => [...prev, `[SYSTEM] Comparison completed for ${selectedAlgorithms.length} algorithms`]);
      toast.success('Algorithm comparison completed');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Comparison failed';
      setLogs(prev => [...prev, `[ERROR] ${msg}`]);
      toast.error(msg);
    } finally {
      setComparing(false);
    }
  };

  const toggleAlgorithmSelection = (algoId: string) => {
    setSelectedAlgorithms(prev =>
      prev.includes(algoId)
        ? prev.filter(id => id !== algoId)
        : [...prev, algoId]
    );
  };

  const selectedAlgo = algoMetadata[algo];
  const taskType = selectedAlgo?.description?.toLowerCase().includes('clustering') ? 'clustering' : 'supervised';
  const currentSteps = taskType === 'clustering' ? STEP_SEQUENCES.clustering : STEP_SEQUENCES.supervised;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Training"
        description="Build and train professional-grade ML models step-by-step."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Training' }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={comparisonMode ? 'primary' : 'outline'}
              onClick={() => {
                setComparisonMode(!comparisonMode);
                setSelectedAlgorithms([]);
                setComparisonResults(null);
              }}
            >
              {comparisonMode ? 'Exit Compare' : 'Compare Mode'}
            </Button>
            <Button
              leftIcon={status === 'training' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              onClick={startTraining}
              disabled={status === 'training' || comparisonMode}
            >
              {status === 'training' ? 'Training...' : 'Start Training'}
            </Button>
            {comparisonMode && (
              <Button
                leftIcon={comparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
                onClick={startComparison}
                disabled={comparing || selectedAlgorithms.length === 0}
                variant="primary"
              >
                {comparing ? 'Comparing...' : `Compare Selected (${selectedAlgorithms.length})`}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Configuration Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="overflow-visible">
            <div className="flex items-center gap-2 mb-4">
              <Database className="h-5 w-5 text-primary-600" />
              <h3 className="font-bold">1. Dataset & Target</h3>
            </div>
            <div className="space-y-4">
              <Select
                label="Select Dataset"
                options={datasets.map(d => ({ value: d._id, label: d.name }))}
                value={dataset}
                onChange={e => handleDatasetChange(e.target.value)}
              />
              {taskType !== 'clustering' && (
                <>
                  <Select
                    label="Target Column"
                    options={datasets.find(d => d._id === dataset)?.columns.map((c: string) => ({ value: c, label: c })) || []}
                    value={targetColumn}
                    onChange={e => setTargetColumn(e.target.value)}
                  />
                  {problemType && (
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={problemType === 'regression' ? 'primary' : problemType === 'classification' ? 'success' : 'secondary'}
                        className="text-[10px] font-bold uppercase tracking-wider"
                      >
                        Problem type: {problemType}
                      </Badge>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>

          {(analyzing || recommendation?.recommended_algorithm) && (
            <Card className="bg-primary-500/10 border-primary-500/30">
              <div className="flex items-start gap-3">
                <Sparkles className="h-5 w-5 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary-600 dark:text-primary-400">
                      AI Smart Recommendation
                    </span>
                    {analyzing && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary-600 dark:text-primary-400" />}
                  </div>
                  {analyzing && !recommendation ? (
                    <p className="text-xs text-ink-500 dark:text-ink-400 mt-1.5 animate-pulse">
                      Analyzing dataset parameters to suggest optimal ML algorithm...
                    </p>
                  ) : recommendation?.recommended_algorithm ? (
                    <>
                      <p className="text-sm font-bold text-ink-900 dark:text-ink-50 mt-1">
                        Suggested: {algoMetadata[recommendation.recommended_algorithm]?.label || recommendation.recommended_algorithm}
                      </p>
                      <p className="text-xs text-ink-600 dark:text-ink-400 mt-1 leading-relaxed">
                        {recommendation.reason}
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            </Card>
          )}

          {/* Data Sanity Checks Warning Banners */}
          {sanityChecks?.warnings && sanityChecks.warnings.length > 0 && (
            <div className="space-y-2">
              {sanityChecks.warnings.map((warning, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border text-sm",
                    warning.type === 'critical'
                      ? "bg-danger-50 dark:bg-danger-500/10 border-danger-200 dark:border-danger-500/30 text-danger-900 dark:text-danger-100"
                      : warning.type === 'warning'
                      ? "bg-warning-50 dark:bg-warning-500/10 border-warning-200 dark:border-warning-500/30 text-warning-900 dark:text-warning-100"
                      : "bg-info-50 dark:bg-info-500/10 border-info-200 dark:border-info-500/30 text-info-900 dark:text-info-100"
                  )}
                >
                  <Info className={cn(
                    "h-4 w-4 mt-0.5 shrink-0",
                    warning.type === 'critical' ? "text-danger-600" :
                    warning.type === 'warning' ? "text-warning-600" : "text-info-600"
                  )} />
                  <span>{warning.message}</span>
                </div>
              ))}
            </div>
          )}

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="h-5 w-5 text-secondary-600" />
              <h3 className="font-bold">2. Algorithm</h3>
              {comparisonMode && (
                <Badge variant="primary" className="text-[10px]">Multi-Select Active</Badge>
              )}
            </div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {Object.entries(algoMetadata).map(([id, meta]) => (
                <button
                  key={id}
                  onClick={() => comparisonMode ? toggleAlgorithmSelection(id) : setAlgo(id)}
                  className={cn(
                    "w-full text-left p-3 rounded-xl border transition-all group",
                    !comparisonMode && algo === id
                      ? "border-primary-500 bg-primary-50/50 dark:bg-primary-500/10 shadow-sm"
                      : comparisonMode && selectedAlgorithms.includes(id)
                      ? "border-primary-500 bg-primary-50/50 dark:bg-primary-500/10"
                      : "border-ink-200 dark:border-ink-700 hover:border-ink-300"
                  )}
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center gap-2">
                      {comparisonMode && (
                        <input
                          type="checkbox"
                          checked={selectedAlgorithms.includes(id)}
                          onChange={() => {}}
                          className="rounded border-ink-300 text-primary-600"
                          onClick={(e) => e.stopPropagation()}
                        />
                      )}
                      <span className="font-bold text-sm">{meta.label}</span>
                    </div>
                    {!comparisonMode && algo === id && <div className="h-2 w-2 rounded-full bg-primary-500 mt-1" />}
                  </div>
                  <p className="text-[10px] text-ink-500 line-clamp-1">{meta.description}</p>
                </button>
              ))}
            </div>
          </Card>

          {selectedAlgo && (
            <Card className="bg-primary-50/30 dark:bg-primary-500/5 border-primary-100 dark:border-primary-500/20">
              <div className="flex items-start gap-3">
                <div className="mt-1 p-1.5 rounded-lg bg-primary-100 dark:bg-primary-500/20 text-primary-600">
                  <Info className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-primary-900 dark:text-primary-100 mb-1">Math Foundation</h4>
                  <div className="font-mono text-xs text-primary-700 dark:text-primary-300 bg-white/50 dark:bg-ink-900/50 p-2 rounded-lg mb-2">
                    {selectedAlgo.formula}
                  </div>
                  <p className="text-xs text-ink-600 dark:text-ink-400">{selectedAlgo.description}</p>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Training Main Area */}
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-primary-600" />
                <h3 className="font-bold">Step-by-Step Pipeline</h3>
              </div>
              <Badge
                variant={status === 'completed' ? 'success' : status === 'training' ? 'warning' : status === 'failed' ? 'danger' : 'neutral'}
                dot
              >
                {status.toUpperCase()}
              </Badge>
            </div>

            <div className="space-y-4">
              {currentSteps.map((step, idx) => {
                const stepStatusVal = stepStatus[step];
                const isRunning = stepStatusVal === 'running';
                const isCompleted = stepStatusVal === 'completed';
                const isPending = !isRunning && !isCompleted;

                return (
                  <div
                    key={step}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-2xl border transition-all",
                      isRunning ? "border-primary-500 bg-primary-50/30 dark:bg-primary-500/5 ring-1 ring-primary-500/20" : "border-ink-100 dark:border-ink-800",
                      isPending ? "opacity-50" : "opacity-100"
                    )}
                  >
                    <div className={cn(
                      "flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm",
                      isCompleted ? "bg-success-100 dark:bg-success-500/20 text-success-600" :
                      isRunning ? "bg-primary-100 dark:bg-primary-500/20 text-primary-600" :
                      "bg-ink-100 dark:bg-ink-800 text-ink-400"
                    )}>
                      {isCompleted ? <CheckCircle2 className="h-5 w-5" /> :
                       isRunning ? <Loader2 className="h-5 w-5 animate-spin" /> :
                       idx + 1}
                    </div>

                    <div className="flex-1">
                      <p className={cn("font-bold text-sm", isRunning && "text-primary-600")}>
                        {STEP_LABELS[step] || step}
                      </p>
                      {isRunning && <p className="text-[10px] text-primary-500 mt-0.5">Processing real formula implementation...</p>}
                    </div>

                    {isCompleted && (
                      <div className="flex items-center gap-1.5 text-success-600">
                        <span className="text-[10px] font-bold uppercase tracking-wider">Verified</span>
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Live Metric Curve */}
          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 mb-6">
              <Activity className="h-5 w-5 text-primary-600" />
              <h3 className="font-bold">
                {comparisonMode ? 'Algorithm Comparison Results' : 'Live Performance Kernel'}
              </h3>
            </div>

            {comparisonMode && comparisonResults ? (
              <div className="p-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-200 dark:border-ink-700">
                      <th className="text-left p-3 font-semibold text-ink-500">Algorithm</th>
                      <th className="text-left p-3 font-semibold text-ink-500">Status</th>
                      <th className="text-left p-3 font-semibold text-ink-500">Accuracy</th>
                      <th className="text-left p-3 font-semibold text-ink-500">F1 Score</th>
                      <th className="text-left p-3 font-semibold text-ink-500">RMSE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonResults.map((result, idx) => (
                      <tr key={idx} className="border-b border-ink-100 dark:border-ink-800 last:border-0">
                        <td className="p-3 font-medium">{algoMetadata[result.algorithm]?.label || result.algorithm}</td>
                        <td className="p-3">
                          <Badge variant={result.status === 'success' ? 'success' : 'danger'}>
                            {result.status}
                          </Badge>
                        </td>
                        <td className="p-3">{result.metrics?.accuracy ? (result.metrics.accuracy * 100).toFixed(2) + '%' : '—'}</td>
                        <td className="p-3">{result.metrics?.f1_score ? result.metrics.f1_score.toFixed(3) : '—'}</td>
                        <td className="p-3">{result.metrics?.rmse ? result.metrics.rmse.toFixed(3) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : curveUnavailable ? (
              <div className="py-12 text-center text-ink-400">
                <Info className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p className="text-xs uppercase font-bold tracking-widest">{curveUnavailable}</p>
              </div>
            ) : curveData.length > 0 ? (
              <div className="h-[320px] w-full p-4">
                <LineChartCard
                  data={curveData}
                  xKey="iteration"
                  lines={[
                    { key: 'train', name: `Train ${curveData[0]?.name || ''}`, color: '#8B5CF6' },
                    { key: 'val', name: `Val ${curveData[0]?.name || ''}`, color: '#A78BFA' }
                  ].filter(l => l.key === 'train' || (l.key === 'val' && curveData[0]?.val !== null))}
                />
                <div className="flex justify-between items-center px-8 mt-2">
                   <p className="text-[9px] text-ink-400 font-bold uppercase tracking-[0.2em]">Start</p>
                   <p className="text-[10px] text-primary-500 font-black uppercase tracking-widest">
                     Iterative Optimization Flow
                   </p>
                   <p className="text-[9px] text-ink-400 font-bold uppercase tracking-[0.2em]">Convergence</p>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-ink-400">
                <Loader2 className="h-10 w-10 animate-spin mx-auto mb-3 opacity-20" />
                <p className="text-xs uppercase font-bold tracking-widest">
                  {status === 'training' ? 'Computing first iteration...' : 'Awaiting kernel execution...'}
                </p>
              </div>
            )}
          </Card>

          <Card className="bg-ink-950 border-ink-800 p-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-ink-800 bg-ink-900/50">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-ink-400" />
                <span className="text-xs font-mono text-ink-400 uppercase tracking-widest">Execution Engine Console</span>
              </div>
              <div className="flex gap-1.5">
                <div className="h-2 w-2 rounded-full bg-danger-500/20 border border-danger-500/50" />
                <div className="h-2 w-2 rounded-full bg-warning-500/20 border border-warning-500/50" />
                <div className="h-2 w-2 rounded-full bg-success-500/20 border border-success-500/50" />
              </div>
            </div>
            <div
              ref={logRef}
              className="h-64 overflow-y-auto p-4 font-mono text-[11px] leading-relaxed custom-scrollbar"
            >
              {logs.length === 0 ? (
                <div className="flex items-center gap-2 text-ink-600 italic">
                  <ChevronRight className="h-3 w-3" />
                  <span>Awaiting execution parameters...</span>
                </div>
              ) : (
                <div className="space-y-1">
                  {logs.map((log, i) => (
                    <div key={i} className="flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
                      <span className="text-ink-700 select-none">[{i.toString().padStart(3, '0')}]</span>
                      <span className={cn(
                        log.includes('[ERROR]') ? 'text-danger-400' :
                        log.includes('[SYSTEM]') ? 'text-primary-400' :
                        log.includes('successfully') ? 'text-success-400' :
                        'text-ink-300'
                      )}>
                        {log}
                      </span>
                    </div>
                  ))}
                  {status === 'training' && (
                    <div className="flex gap-3 text-primary-500 animate-pulse">
                      <span className="text-ink-700">[{logs.length.toString().padStart(3, '0')}]</span>
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Executing kernel...
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
