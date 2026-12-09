import { useEffect, useState } from 'react';
import { BookOpenCheck, Check, ClipboardList, RefreshCw, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Card, PageHeader } from '../../components/ui';
import api from '../../services/api';

interface DatasetOption {
  _id: string;
  name: string;
}

interface ModelOption {
  _id: string;
  name: string;
  algorithm?: string;
}

interface ResearchSuggestion {
  id: string;
  title: string;
  rationale: string;
  evidenceRefs: string[];
  executable: boolean;
}

interface ResearchExperiment {
  _id: string;
  suggestionId: string;
  status: 'pending_approval' | 'queued' | 'running' | 'completed' | 'failed';
  plan: { targetColumn: string; scenarios: Array<{ kind: string; column: string; severity: number }> };
  stressTestId?: string;
  result?: {
    taskType: string;
    sampleCount: number;
    baselineMetrics: Record<string, number>;
    scenarios: Array<{
      kind: string;
      column?: string;
      metrics: Record<string, { baseline: number; mean: number; degradation: number }>;
    }>;
    warnings: string[];
  } | null;
  error?: string;
}

interface ResearchSession {
  _id: string;
  question: string;
  datasetId: string;
  modelId: string;
  evidence: {
    capturedAt: string;
    sourceRefs: string[];
    dataset: { id: string; name: string; rowCount?: number; columns: string[]; qualityScore?: number };
    model: { id: string; name: string; algorithm?: string; taskType?: string; metrics: Record<string, unknown> };
  };
  suggestions: ResearchSuggestion[];
  experiments?: ResearchExperiment[];
  createdAt: string;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { error?: unknown; detail?: unknown } } }).response;
    if (typeof response?.data?.error === 'string') return response.data.error;
    if (typeof response?.data?.detail === 'string') return response.data.detail;
  }
  return error instanceof Error ? error.message : 'Research operation failed';
}

export default function ResearchScientistPage() {
  const [datasets, setDatasets] = useState<DatasetOption[]>([]);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [sessions, setSessions] = useState<ResearchSession[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [modelId, setModelId] = useState('');
  const [question, setQuestion] = useState('');
  const [selectedSession, setSelectedSession] = useState<ResearchSession | null>(null);
  const [targetColumn, setTargetColumn] = useState('');
  const [featureColumn, setFeatureColumn] = useState('');
  const [severity, setSeverity] = useState(0.1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [actingOnExperiment, setActingOnExperiment] = useState('');

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [datasetResponse, modelResponse, sessionResponse] = await Promise.all([
        api.get('/datasets/project/all'),
        api.get('/models'),
        api.get('/research/sessions')
      ]);
      const nextDatasets = Array.isArray(datasetResponse.data) ? datasetResponse.data : [];
      const nextModels = Array.isArray(modelResponse.data) ? modelResponse.data : [];
      setDatasets(nextDatasets);
      setModels(nextModels);
      setSessions(Array.isArray(sessionResponse.data) ? sessionResponse.data : []);
      setDatasetId(current => current || nextDatasets[0]?._id || '');
      setModelId(current => current || nextModels[0]?._id || '');
    } catch (error) {
      console.error('Failed to load Research Scientist resources:', error);
      toast.error('Could not load models, datasets, or research sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  const hasActiveExperiment = selectedSession?.experiments?.some(
    experiment => experiment.status === 'queued' || experiment.status === 'running'
  ) ?? false;

  useEffect(() => {
    const sessionId = selectedSession?._id;
    if (!sessionId || !hasActiveExperiment) return;

    const timer = window.setInterval(() => {
      Promise.all([
        api.get(`/research/sessions/${sessionId}`),
        api.get('/research/sessions')
      ]).then(([sessionResponse, listResponse]) => {
        setSelectedSession(sessionResponse.data);
        setSessions(Array.isArray(listResponse.data) ? listResponse.data : []);
      }).catch(error => {
        console.error('Failed to refresh research experiment status:', error);
      });
    }, 2000);

    return () => window.clearInterval(timer);
  }, [selectedSession?._id, hasActiveExperiment]);

  const refreshSelected = async (sessionId: string) => {
    const [sessionResponse, listResponse] = await Promise.all([
      api.get(`/research/sessions/${sessionId}`),
      api.get('/research/sessions')
    ]);
    setSelectedSession(sessionResponse.data);
    setSessions(Array.isArray(listResponse.data) ? listResponse.data : []);
  };

  const createSession = async () => {
    if (!datasetId || !modelId || !question.trim()) {
      toast.error('Select a dataset and model, and describe the research question');
      return;
    }
    setCreating(true);
    try {
      const response = await api.post('/research/sessions', {
        datasetId,
        modelId,
        question: question.trim()
      });
      await refreshSelected(response.data._id);
      toast.success('Evidence-linked research session created');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const openSession = async (sessionId: string) => {
    try {
      await refreshSelected(sessionId);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    }
  };

  const createExperiment = async (suggestion: ResearchSuggestion) => {
    if (!selectedSession || !targetColumn || !featureColumn) {
      toast.error('Choose separate target and feature columns first');
      return;
    }
    setActingOnExperiment(suggestion.id);
    try {
      await api.post(`/research/sessions/${selectedSession._id}/experiments`, {
        suggestionId: suggestion.id,
        targetColumn,
        featureColumn,
        severity: Number(severity)
      });
      await refreshSelected(selectedSession._id);
      toast.success('Experiment plan saved; it requires your approval before execution');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setActingOnExperiment('');
    }
  };

  const approveExperiment = async (experiment: ResearchExperiment) => {
    if (!selectedSession) return;
    setActingOnExperiment(experiment._id);
    try {
      await api.post(`/research/experiments/${experiment._id}/approve`);
      await refreshSelected(selectedSession._id);
      toast.success('Experiment approved and queued for execution');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
      await refreshSelected(selectedSession._id);
    } finally {
      setActingOnExperiment('');
    }
  };

  const columns = selectedSession?.evidence.dataset.columns || [];
  const featureChoices = columns.filter(column => column !== targetColumn);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Research Scientist"
        description="Turn owned model and dataset evidence into reviewable research suggestions and approval-gated experiments."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Research Scientist' }]}
        actions={<Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadWorkspace()}>Refresh</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-primary-500/10 p-3 text-primary-600 dark:text-primary-300"><BookOpenCheck className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">Start a research session</h2>
              <p className="text-sm text-ink-500 dark:text-ink-400">Suggestions are generated locally from saved metadata; no dataset rows are sent to an external LLM.</p>
            </div>
          </div>
          {loading ? <p className="text-sm text-ink-500">Loading resources…</p> : (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Dataset
                <select value={datasetId} onChange={event => setDatasetId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a dataset</option>
                  {datasets.map(dataset => <option key={dataset._id} value={dataset._id}>{dataset.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300">
                Model
                <select value={modelId} onChange={event => setModelId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a model</option>
                  {models.map(model => <option key={model._id} value={model._id}>{model.name} · {model.algorithm || 'model'}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-ink-700 dark:text-ink-300 md:col-span-2">
                Research question
                <textarea value={question} onChange={event => setQuestion(event.target.value)} maxLength={500} rows={3} placeholder="What should I investigate about this model and dataset?" className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
                <span className="mt-1 block text-xs text-ink-400">{question.length}/500 · stored as your research focus</span>
              </label>
              <div className="md:col-span-2">
                <Button loading={creating} disabled={!datasets.length || !models.length} onClick={() => void createSession()}>
                  Generate evidence-linked suggestions
                </Button>
              </div>
            </div>
          )}
          <div className="mt-5 flex gap-3 rounded-2xl border border-warning-400/30 bg-warning-400/5 p-4 text-sm text-ink-600 dark:text-ink-300">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning-500" />
            <p>Suggestions are heuristic prompts, not scientific findings. Each cites saved source records. Experiment plans cannot run until you explicitly approve them.</p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Research history</h2>
          {sessions.length === 0 && <p className="text-sm text-ink-500">No research sessions yet.</p>}
          <ul className="max-h-96 space-y-2 overflow-auto">
            {sessions.map(session => (
              <li key={session._id}>
                <button type="button" onClick={() => void openSession(session._id)} className="w-full rounded-xl border border-ink-200 p-3 text-left hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/50">
                  <span className="block line-clamp-2 text-sm font-medium">{session.question}</span>
                  <span className="text-xs text-ink-500">{new Date(session.createdAt).toLocaleString()}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {selectedSession && (
        <div className="space-y-6">
          <Card>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink-900 dark:text-ink-50">Evidence snapshot</h2>
                <p className="text-sm text-ink-500">{selectedSession.question}</p>
              </div>
              <span className="rounded-lg bg-ink-100 px-3 py-2 text-xs dark:bg-ink-800">
                Captured {new Date(selectedSession.evidence.capturedAt).toLocaleString()}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-700">
                <p className="text-xs uppercase text-ink-500">Dataset source</p>
                <p className="font-medium">{selectedSession.evidence.dataset.name}</p>
                <p className="text-xs text-ink-500">{selectedSession.evidence.dataset.rowCount ?? 'Unknown'} rows · {selectedSession.evidence.dataset.columns.length} columns · quality {selectedSession.evidence.dataset.qualityScore ?? 'not recorded'}</p>
                <code className="mt-1 block break-all text-[10px] text-ink-400">{selectedSession.evidence.sourceRefs[0]}</code>
              </div>
              <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-700">
                <p className="text-xs uppercase text-ink-500">Model source</p>
                <p className="font-medium">{selectedSession.evidence.model.name}</p>
                <p className="text-xs text-ink-500">{selectedSession.evidence.model.algorithm || 'Algorithm not recorded'} · {selectedSession.evidence.model.taskType || 'task type unknown'}</p>
                <code className="mt-1 block break-all text-[10px] text-ink-400">{selectedSession.evidence.sourceRefs[1]}</code>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="mb-1 font-semibold text-ink-900 dark:text-ink-50">Generated suggestions</h2>
            <p className="mb-4 text-xs text-ink-500">Heuristic suggestions use the evidence snapshot above. Validate each idea independently.</p>
            <div className="space-y-3">
              {selectedSession.suggestions.map(suggestion => (
                <article key={suggestion.id} className="rounded-2xl border border-ink-200 p-4 dark:border-ink-700">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium text-ink-900 dark:text-ink-50">{suggestion.title}</h3>
                      <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">{suggestion.rationale}</p>
                      <p className="mt-2 text-xs text-ink-500">Evidence: {suggestion.evidenceRefs.join(', ')}</p>
                    </div>
                    {suggestion.executable && (
                      <span className="rounded-lg bg-primary-500/10 px-2.5 py-1 text-xs text-primary-700 dark:text-primary-300">Approval required</span>
                    )}
                  </div>
                  {suggestion.executable && (
                    <div className="mt-4 grid gap-3 md:grid-cols-4">
                      <select value={targetColumn} onChange={event => setTargetColumn(event.target.value)} className="rounded-xl border border-ink-200 bg-white/70 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900/60">
                        <option value="">Target column</option>
                        {columns.map(column => <option key={column} value={column}>{column}</option>)}
                      </select>
                      <select value={featureColumn} onChange={event => setFeatureColumn(event.target.value)} className="rounded-xl border border-ink-200 bg-white/70 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900/60">
                        <option value="">Feature to shuffle</option>
                        {featureChoices.map(column => <option key={column} value={column}>{column}</option>)}
                      </select>
                      <label className="text-xs text-ink-500">
                        Severity {severity.toFixed(2)}
                        <input type="range" min={0.01} max={0.5} step={0.01} value={severity} onChange={event => setSeverity(Number(event.target.value))} className="mt-2 block w-full" />
                      </label>
                      <Button size="sm" loading={actingOnExperiment === suggestion.id} onClick={() => void createExperiment(suggestion)}>
                        <ClipboardList className="mr-2 h-4 w-4" /> Propose experiment
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold text-ink-900 dark:text-ink-50">Experiment plans and results</h2>
            {!selectedSession.experiments?.length && <p className="text-sm text-ink-500">No plans have been created for this session.</p>}
            <div className="space-y-3">
              {selectedSession.experiments?.map(experiment => (
                <div key={experiment._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 p-4 dark:border-ink-700">
                  <div>
                    <p className="font-medium">{experiment.plan.scenarios[0]?.kind || 'Experiment'} · target {experiment.plan.targetColumn}</p>
                    <p className="text-xs text-ink-500">Status: {experiment.status.replace(/_/g, ' ')} · {experiment.plan.scenarios[0]?.column}</p>
                    {experiment.stressTestId && <p className="text-xs text-success-600">Measured Stress Test: {experiment.stressTestId}</p>}
                    {experiment.result && (
                      <div className="mt-2 text-xs text-ink-500">
                        <p>{experiment.result.taskType} · {experiment.result.sampleCount} measured rows · baseline {Object.entries(experiment.result.baselineMetrics).map(([metric, value]) => `${metric} ${value.toFixed(3)}`).join(', ')}</p>
                        {experiment.result.scenarios.map((scenario, index) => (
                          <p key={`${scenario.kind}-${index}`}>
                            {scenario.kind.replace(/_/g, ' ')}{scenario.column ? ` · ${scenario.column}` : ''}: {Object.entries(scenario.metrics).map(([metric, values]) => `${metric} degradation ${values.degradation.toFixed(3)}`).join(', ')}
                          </p>
                        ))}
                        {experiment.result.warnings.map(warning => <p key={warning} className="text-warning-600">{warning}</p>)}
                      </div>
                    )}
                    {experiment.error && <p className="text-xs text-danger-500">{experiment.error}</p>}
                  </div>
                  {experiment.status === 'pending_approval' && (
                    <Button size="sm" loading={actingOnExperiment === experiment._id} leftIcon={<Check className="h-4 w-4" />} onClick={() => void approveExperiment(experiment)}>
                      Approve & run
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
