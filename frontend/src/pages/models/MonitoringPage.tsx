import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Activity, Clock, AlertCircle, Zap, ShieldCheck,
  BarChart3, RefreshCw, ExternalLink,
  ChevronUp, ChevronDown
} from 'lucide-react';
import { PageHeader, Card, Button, Badge } from '../../components/ui';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { cn } from '../../utils';

export default function MonitoringPage() {
  const { modelId } = useParams();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get(`/models/${modelId}/monitoring`);
        setStats(res.data);
      } catch (err) {
        toast.error('Failed to load monitoring stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [modelId]);

  if (loading) return <div className="flex items-center justify-center h-96"><RefreshCw className="h-8 w-8 animate-spin text-primary-600" /></div>;
  if (!stats) return <div className="text-center py-20">Model stats not available</div>;

  const accuracyData = stats.accuracyHistory.map((val: number, i: number) => ({ time: `T-${5-i}`, value: val * 100 }));
  const latencyData = stats.latencyHistory.map((val: number, i: number) => ({ time: `T-${5-i}`, value: val }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Monitoring"
        description={`Real-time performance and health tracking for model ${modelId?.slice(-8)}`}
        breadcrumbs={[{ label: 'Models', path: '/app/models' }, { label: 'Monitoring' }]}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="success" dot className="px-3 py-1.5">Live</Badge>
            <Button variant="outline" size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
          </div>
        }
      />

      {/* Hero Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Avg Latency', value: `${stats.avgLatency}ms`, icon: Clock, color: 'primary', trend: -2.4 },
          { label: 'Total Predictions', value: stats.totalPredictions.toLocaleString(), icon: Zap, color: 'accent', trend: 12.5 },
          { label: 'Error Rate', value: `${((stats.errorCount / stats.totalPredictions) * 100).toFixed(2)}%`, icon: AlertCircle, color: 'danger', trend: 0.1 },
          { label: 'Drift Score', value: stats.lastDriftScore.toFixed(3), icon: ShieldCheck, color: 'success', trend: -0.01 },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-start justify-between">
              <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center',
                s.color === 'primary' && 'bg-primary-100 text-primary-600 dark:bg-primary-500/20',
                s.color === 'accent' && 'bg-accent-100 text-accent-600 dark:bg-accent-500/20',
                s.color === 'danger' && 'bg-danger-100 text-danger-600 dark:bg-danger-500/20',
                s.color === 'success' && 'bg-success-100 text-success-600 dark:bg-success-500/20',
              )}>
                <s.icon className="h-5 w-5" />
              </div>
              <div className={cn('flex items-center text-xs font-bold', s.trend > 0 ? 'text-danger-600' : 'text-success-600')}>
                {s.trend > 0 ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {Math.abs(s.trend)}%
              </div>
            </div>
            <div className="mt-3">
              <p className="text-xs text-ink-400 uppercase tracking-wider font-semibold">{s.label}</p>
              <p className="text-2xl font-bold text-ink-900 dark:text-ink-50">{s.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Accuracy History */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-ink-900 dark:text-ink-50 flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary-600" /> Accuracy Over Time
            </h3>
            <Badge variant="neutral">Last 24h</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={accuracyData}>
                <defs>
                  <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" hide />
                <YAxis domain={[90, 100]} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#0ea5e9" fillOpacity={1} fill="url(#colorAcc)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Latency History */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-ink-900 dark:text-ink-50 flex items-center gap-2">
              <Clock className="h-5 w-5 text-accent-600" /> API Latency (ms)
            </h3>
            <Badge variant="neutral">P95: 52ms</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={latencyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" hide />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={3} dot={{ fill: '#f59e0b', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Infrastructure Monitoring */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-secondary-600" /> Deployment Info
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-ink-50 dark:bg-ink-800/60 border border-ink-100 dark:border-ink-700">
              <span className="text-sm text-ink-500">API Documentation (Swagger)</span>
              <div className="flex items-center gap-2">
                <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                  View Docs <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-ink-50 dark:bg-ink-800/60 border border-ink-100 dark:border-ink-700">
              <span className="text-sm text-ink-500">Public Prediction URL</span>
              <div className="flex items-center gap-2">
                <code className="text-[10px] bg-ink-200 dark:bg-ink-700 px-2 py-1 rounded truncate max-w-[200px]">
                  http://localhost:8000/api/v1/model/public/predict/{modelId}
                </code>
                <button onClick={() => { navigator.clipboard.writeText(`http://localhost:8000/api/v1/model/public/predict/${modelId}`); toast.success('URL Copied'); }} className="text-primary-600 hover:text-primary-700">
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-ink-100 dark:border-ink-700">
                <p className="text-xs text-ink-400 font-bold uppercase mb-2">Resource Usage</p>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs"><span>CPU</span><span>{stats.cpuUsage}</span></div>
                    <div className="h-1.5 rounded-full bg-ink-100 dark:bg-ink-800"><div className="h-full rounded-full bg-primary-500 w-[12%]" /></div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs"><span>RAM</span><span>{stats.ramUsage}</span></div>
                    <div className="h-1.5 rounded-full bg-ink-100 dark:bg-ink-800"><div className="h-full rounded-full bg-secondary-500 w-[25%]" /></div>
                  </div>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-ink-100 dark:border-ink-700">
                <p className="text-xs text-ink-400 font-bold uppercase mb-2">Version History</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">v1.0.2 (Active)</span>
                    <span className="text-ink-400">2h ago</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span>v1.0.1</span>
                    <span className="text-ink-400">1d ago</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span>v1.0.0</span>
                    <span className="text-ink-400">3d ago</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-primary-600 text-white relative isolate overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute top-0 right-0 z-0 p-4 opacity-[0.08]">
            <Zap className="h-20 w-20" />
          </div>
          <h3 className="font-bold text-lg mb-2 pr-20 relative z-10">Optimization Tip</h3>
          <p className="text-sm text-primary-100 mb-6 pr-20 relative z-10">
            We detected that your model latency increased by 5% in the last hour. Switching to <b>ONNX Runtime</b> could reduce latency by up to 40%.
          </p>
          <Button variant="outline" className="w-full bg-white/10 border-white/20 hover:bg-white/20 text-white relative z-10">
            Apply Optimization
          </Button>
        </Card>
      </div>
    </div>
  );
}
