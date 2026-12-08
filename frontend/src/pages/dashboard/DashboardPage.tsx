import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Icons from 'lucide-react';
import {
  TrendingUp, TrendingDown, ArrowRight, Activity, Upload, BrainCircuit,
  Lightbulb, FileText, Boxes, Database, Sparkles, HardDrive, Cpu,
  Rocket,
} from 'lucide-react';
import { PageHeader, Card, Badge, Button, ChartCard, AreaChartCard, PieChartCard } from '../../components/ui';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatRelative, cn } from '../../utils';

const activityIcon: Record<string, any> = {
  deploy: Rocket, train: BrainCircuit, upload: Upload, report: FileText, predict: Lightbulb, archive: Boxes,
};

const colorMap: Record<string, string> = {
  primary: 'from-primary-500/20 to-primary-500/5 text-primary-600 dark:text-primary-400',
  secondary: 'from-secondary-500/20 to-secondary-500/5 text-secondary-600 dark:text-secondary-400',
  accent: 'from-accent-500/20 to-accent-500/5 text-accent-600 dark:text-accent-400',
  success: 'from-success-500/20 to-success-500/5 text-success-600 dark:text-success-400',
};

const STORAGE_TOTAL = 1;

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await api.get('/dashboard/stats');
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
        setData({});
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const {
    stats = [],
    recentActivity = [],
    recentDatasets = [],
    recentModels = [],
    avgQuality = 0,
    deployedCount = 0,
    accuracyTrend = [],
    predictionsByModel = [],
    storageUsed = 0,
    runningJobs = 0,
    latestTrainingRun = null
  } = data || {};

  const storagePct = Math.min(100, Math.round((storageUsed / STORAGE_TOTAL) * 100));
  const datasetCount = Number(stats.find((stat: any) => stat.id === 'datasets')?.value || 0);

  const quickActions = [
    { label: 'Upload Dataset', icon: 'Upload', path: '/app/datasets', color: 'primary' },
    { label: 'Train Model', icon: 'BrainCircuit', path: '/app/training', color: 'secondary' },
    { label: 'Run Prediction', icon: 'Lightbulb', path: '/app/prediction', color: 'accent' },
    { label: 'View Reports', icon: 'FileText', path: '/app/reports', color: 'success' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'there'} 👋`}
        description="Here's what's happening across your ML workspace today."
        breadcrumbs={[{ label: 'Dashboard' }]}
      />

      {/* Stat cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s: any, i: number) => {
          const Icon = (Icons as any)[s.icon] || Icons.Circle;
          const up = s.trend === 'up';
          return (
            <motion.div
              key={s.id || i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <Card hover className="h-full">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-ink-500 dark:text-ink-400">{s.label}</p>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-ink-900 dark:text-ink-50">{s.value}</p>
                  </div>
                  <div className={cn('h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-gradient-to-br flex items-center justify-center shrink-0', colorMap[s.color])}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs">
                  <span className={cn('inline-flex items-center gap-0.5 font-semibold', up ? 'text-success-600' : 'text-danger-500')}>
                    {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                    {s.change}%
                  </span>
                  <span className="text-ink-400">vs last month</span>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {quickActions.map((a, i) => {
          const Icon = (Icons as any)[a.icon] || Icons.Circle;
          return (
            <motion.button
              key={a.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 + i * 0.06 }}
              whileHover={{ y: -4 }}
              onClick={() => navigate(a.path)}
              className="glass-card p-4 sm:p-5 text-left group hover:shadow-glow transition-shadow"
            >
              <div className={cn('h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br flex items-center justify-center mb-3', colorMap[a.color])}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="font-semibold text-sm sm:text-base text-ink-900 dark:text-ink-50">{a.label}</p>
              <span className="mt-1 hidden sm:inline-flex items-center gap-1 text-xs text-ink-400 group-hover:text-primary-600 transition">
                Open <ArrowRight className="h-3 w-3" />
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-4">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center text-primary-600">
                <Cpu className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold">Training Status</h3>
                <p className="text-xs text-ink-400">Active jobs</p>
              </div>
            </div>
            <Badge variant={runningJobs > 0 ? "warning" : "success"} dot>{runningJobs} running</Badge>
          </div>
          <div className="py-8 text-center text-sm text-ink-400">
            {runningJobs > 0
              ? `${runningJobs} model(s) currently training...`
              : latestTrainingRun
                ? `Latest run: ${latestTrainingRun.status}${latestTrainingRun.accuracy != null ? ` · Accuracy ${(latestTrainingRun.accuracy * 100).toFixed(1)}%` : ''}`
                : 'No training runs yet'}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-9 w-9 rounded-xl bg-secondary-100 dark:bg-secondary-500/20 flex items-center justify-center text-secondary-600">
              <HardDrive className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold">Storage</h3>
              <p className="text-xs text-ink-400">Usage</p>
            </div>
          </div>
          <div className="relative h-32 flex items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" fill="none" strokeWidth="10" className="stroke-ink-100 dark:stroke-ink-800" />
              <motion.circle
                cx="60" cy="60" r="50" fill="none" strokeWidth="10"
                stroke="currentColor" className="text-primary-500"
                strokeLinecap="round"
                initial={{ strokeDasharray: '0 314' }}
                animate={{ strokeDasharray: `${(storagePct / 100) * 314} 314` }}
                transition={{ duration: 1 }}
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-2xl font-bold">{storagePct}%</p>
              <p className="text-xs text-ink-400">{storageUsed.toFixed(1)} / {STORAGE_TOTAL} GB</p>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-9 w-9 rounded-xl bg-accent-100 dark:bg-accent-500/20 flex items-center justify-center text-accent-600">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold">AI Insights</h3>
              <p className="text-xs text-ink-400">Smart tips</p>
            </div>
          </div>
          {datasetCount > 0 ? (
            <div className="space-y-3">
              <p className="text-xs text-ink-500">
                {datasetCount} dataset{datasetCount === 1 ? '' : 's'} available · Average quality {avgQuality}%.
              </p>
              <p className="text-xs text-ink-500">
                {avgQuality >= 80 ? 'Your data is ready for model training.' : 'Review data quality before training.'}
              </p>
              <Button size="sm" variant="outline" onClick={() => navigate('/app/datasets')}>Review datasets</Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-ink-500">Upload a dataset to generate data-quality insights.</p>
              <Button size="sm" variant="outline" onClick={() => navigate('/app/datasets')}>Upload dataset</Button>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Model Accuracy">
          {accuracyTrend.length > 0 ? (
            <AreaChartCard
              data={accuracyTrend}
              xKey="model"
              areas={[{ key: 'accuracy', name: 'Accuracy', color: '#2563eb' }]}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-ink-400">
              <TrendingUp className="h-8 w-8 mb-2 opacity-20" />
              <p>Train a classification model to see accuracy history</p>
            </div>
          )}
        </ChartCard>
        <ChartCard title="Predictions">
          {predictionsByModel.length > 0 ? (
            <PieChartCard data={predictionsByModel} />
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-ink-400">
              <Activity className="h-8 w-8 mb-2 opacity-20" />
              <p>No data</p>
            </div>
          )}
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">Recent Datasets</h3>
          </div>
          <div className="space-y-2">
            {recentDatasets.map((d: any) => (
              <div key={d._id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-ink-50 dark:hover:bg-ink-800/60 transition">
                <Database className="h-4 w-4 text-primary-600" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{d.name}</p>
                  <p className="text-xs text-ink-400">{d.rowCount?.toLocaleString()} rows</p>
                </div>
              </div>
            ))}
            {recentDatasets.length === 0 && <p className="text-xs text-ink-400 text-center py-4">No datasets</p>}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">Recent Models</h3>
          </div>
          <div className="space-y-2">
            {recentModels.map((m: any) => (
              <div key={m._id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-ink-50 dark:hover:bg-ink-800/60 transition">
                <BrainCircuit className="h-4 w-4 text-secondary-600" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{m.name}</p>
                  <p className="text-xs text-ink-400">{m.type} · v{m.version}</p>
                </div>
              </div>
            ))}
            {recentModels.length === 0 && <p className="text-xs text-ink-400 text-center py-4">No models</p>}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold">Performance</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-500">Avg. Quality</span>
              <span className="font-bold text-success-600">{avgQuality}%</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-500">Deployed</span>
              <span className="font-bold text-ink-900 dark:text-ink-50">{deployedCount}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-500">Total Datasets</span>
              <span className="font-bold text-ink-900 dark:text-ink-50">{stats.find((s: any) => s.id === 'datasets')?.value || 0}</span>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">Recent Activity</h3>
          <Badge variant="neutral" dot>Live</Badge>
        </div>
        <div className="space-y-1">
          {recentActivity.map((a: any, i: number) => {
            const Icon = activityIcon[a.type] || Activity;
            return (
              <div key={a._id || i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-ink-50 dark:hover:bg-ink-800/60 transition">
                <div className="h-9 w-9 rounded-xl bg-ink-100 dark:bg-ink-800 flex items-center justify-center text-ink-500">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <span className="font-semibold">{a.user || 'User'}</span> {a.action}{' '}
                    <span className="font-medium text-primary-600">{a.target}</span>
                  </p>
                </div>
                <span className="text-xs text-ink-400 shrink-0">{formatRelative(a.createdAt)}</span>
              </div>
            );
          })}
          {recentActivity.length === 0 && <p className="text-sm text-ink-400 text-center py-4">No activity</p>}
        </div>
      </Card>
    </div>
  );
}
