import { useCallback, useEffect, useState } from 'react';
import { Download, Network, RefreshCw, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Card, PageHeader } from '../../components/ui';
import api from '../../services/api';

type GraphNodeType =
  | 'project'
  | 'dataset'
  | 'training_run'
  | 'model'
  | 'stress_test'
  | 'fairness_report'
  | 'synthetic_data_run'
  | 'research_session'
  | 'research_experiment';

interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  metadata: Record<string, unknown>;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  truncated: boolean;
  counts: { nodes: number; edges: number };
}

const NODE_TYPE_LABELS: Record<GraphNodeType, string> = {
  project: 'Projects',
  dataset: 'Datasets',
  training_run: 'Training runs',
  model: 'Models',
  stress_test: 'Stress tests',
  fairness_report: 'Fairness reports',
  synthetic_data_run: 'Synthetic data runs',
  research_session: 'Research sessions',
  research_experiment: 'Research experiments'
};

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { error?: unknown; detail?: unknown } } }).response;
    if (typeof response?.data?.error === 'string') return response.data.error;
    if (typeof response?.data?.detail === 'string') return response.data.detail;
  }
  return error instanceof Error ? error.message : 'Knowledge graph operation failed';
}

export default function KnowledgeGraphPage() {
  const [graph, setGraph] = useState<KnowledgeGraph | null>(null);
  const [nodeType, setNodeType] = useState('');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/knowledge-graph', {
        params: { type: nodeType || undefined, search: appliedSearch || undefined }
      });
      setGraph(response.data);
      setSelectedNode(current => response.data.nodes.find((node: GraphNode) => node.id === current?.id) || null);
    } catch (error) {
      console.error('Failed to load owner-scoped knowledge graph:', error);
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [nodeType, appliedSearch]);

  useEffect(() => {
    void loadGraph();
  }, [loadGraph]);

  const exportGraph = async () => {
    setExporting(true);
    try {
      const response = await api.get('/knowledge-graph/export', {
        params: { type: nodeType || undefined, search: appliedSearch || undefined },
        responseType: 'blob'
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'myml-knowledge-graph.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const selectedConnections = selectedNode && graph
    ? graph.edges.filter(edge => edge.source === selectedNode.id || edge.target === selectedNode.id)
    : [];
  const nodeLabels = new Map((graph?.nodes || []).map(node => [node.id, node.label]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="ML Knowledge Graph"
        description="Explore relationships derived from your saved projects, datasets, models, runs, and lab results."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Knowledge Graph' }]}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadGraph()}>Refresh</Button>
            <Button variant="outline" loading={exporting} leftIcon={<Download className="h-4 w-4" />} onClick={() => void exportGraph()}>Export JSON</Button>
          </div>
        }
      />

      <Card>
        <div className="grid gap-3 md:grid-cols-[minmax(180px,0.7fr)_minmax(220px,1fr)_auto]">
          <select value={nodeType} onChange={event => setNodeType(event.target.value)} className="rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 text-sm dark:border-ink-700 dark:bg-ink-900/60">
            <option value="">All record types</option>
            {Object.entries(NODE_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <form onSubmit={event => { event.preventDefault(); setAppliedSearch(search.trim()); }} className="flex gap-2">
            <input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} placeholder="Search node labels" className="min-w-0 flex-1 rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 text-sm dark:border-ink-700 dark:bg-ink-900/60" />
            <Button type="submit" leftIcon={<Search className="h-4 w-4" />}>Search</Button>
          </form>
          <div className="flex items-center justify-end text-xs text-ink-500">
            {graph ? `${graph.counts.nodes} nodes · ${graph.counts.edges} relationships` : 'Loading graph'}
          </div>
        </div>
        {graph?.truncated && <p className="mt-3 text-xs text-warning-600">The graph loads at most the 250 newest records per type before applying filters; older records are not included in this view or export.</p>}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <Network className="h-5 w-5 text-primary-600" />
            <h2 className="font-semibold text-ink-900 dark:text-ink-50">Graph records</h2>
          </div>
          {loading && <p className="text-sm text-ink-500">Loading owned records…</p>}
          {!loading && !graph?.nodes.length && <p className="text-sm text-ink-500">No matching records. Create projects, datasets, models, or lab results to build your graph.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {graph?.nodes.map(node => (
              <button
                type="button"
                key={node.id}
                onClick={() => setSelectedNode(node)}
                className={`rounded-xl border p-3 text-left transition ${selectedNode?.id === node.id ? 'border-primary-500 bg-primary-500/5' : 'border-ink-200 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/50'}`}
              >
                <span className="block text-[10px] uppercase tracking-wide text-ink-500">{NODE_TYPE_LABELS[node.type]}</span>
                <span className="mt-1 block break-words text-sm font-medium">{node.label}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Record details</h2>
          {!selectedNode && <p className="text-sm text-ink-500">Select a graph record to inspect its available metadata and links.</p>}
          {selectedNode && (
            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase text-ink-500">{NODE_TYPE_LABELS[selectedNode.type]}</p>
                <h3 className="break-words font-medium">{selectedNode.label}</h3>
                <code className="break-all text-[10px] text-ink-400">{selectedNode.id}</code>
              </div>
              <div>
                <h4 className="mb-1 text-xs font-semibold uppercase text-ink-500">Available metadata</h4>
                <pre className="overflow-auto rounded-lg bg-ink-50 p-3 text-xs dark:bg-ink-800">{JSON.stringify(selectedNode.metadata, null, 2)}</pre>
              </div>
              <div>
                <h4 className="mb-1 text-xs font-semibold uppercase text-ink-500">Relationships</h4>
                {!selectedConnections.length && <p className="text-xs text-ink-500">No linked records in this graph subset.</p>}
                <ul className="space-y-2">
                  {selectedConnections.map(edge => (
                    <li key={edge.id} className="break-words text-xs text-ink-600 dark:text-ink-300">
                      {edge.relation}: {nodeLabels.get(edge.source)} → {nodeLabels.get(edge.target)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
