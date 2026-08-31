import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Target, TrendingUp, Download, Trophy, Loader2, AlertCircle } from 'lucide-react';
import { PageHeader, Card, Button, Badge, Select, ChartCard, LineChartCard, BarChartCard, EmptyState } from '../../components/ui';
import api from '../../services/api';
import { cn } from '../../utils';

export default function EvaluationPage() {
  const [models, setModels] = useState<any[]>([]);
  const [modelId, setModelId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const res = await api.get('/models');
        setModels(res.data || []);
        if (res.data && res.data.length > 0) {
          setModelId(res.data[0]._id);
        }
      } catch (err: any) {
        console.error('Failed to fetch models', err);
        const errorMsg = err.response?.data?.error || err.message || 'Failed to load models for evaluation';
        setError(errorMsg);
        setModels([]);
      } finally {
        setLoading(false);
      }
    };
    fetchModels();
  }, []);

  const model = models.find((m) => m._id === modelId);
  const metricsData = model?.metrics || {};

  const metrics = [
    { label: 'Accuracy', value: metricsData.accuracy, color: 'primary', icon: Target },
    { label: 'Precision', value: metricsData.precision, color: 'secondary', icon: TrendingUp },
    { label: 'Recall', value: metricsData.recall, color: 'accent', icon: Target },
    { label: 'F1 Score', value: metricsData.f1_score, color: 'success', icon: TrendingUp },
    { label: 'ROC AUC', value: metricsData.roc_auc, color: 'warning', icon: TrendingUp },
  ].filter(m => m.value !== undefined);

  const rocCurve = metricsData.roc_curve ?
    metricsData.roc_curve.fpr.map((fpr: number, i: number) => ({ fpr, tpr: metricsData.roc_curve.tpr[i] })) :
    [];

  const featureImportance = metricsData.feature_importance ?
    Object.entries(metricsData.feature_importance).map(([feature, importance]) => ({ feature, importance: Number(importance) })) :
    [];

  const cm = metricsData.confusion_matrix || [];

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  if (error) return <EmptyState icon={<AlertCircle className="h-12 w-12 text-danger-500" />} title="Error" description={error} />;
  if (models.length === 0) return <EmptyState title="No Models" description="Train a model first to see evaluation metrics." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Evaluation"
        description="Comprehensive metrics, curves, and feature importance for your trained models."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Evaluation' }]}
        actions={
          <div className="flex items-center gap-3">
            <Select
              options={models.map((m) => ({ value: m._id, label: m.name }))}
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="w-64"
            />
            <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={() => toast('Exporting evaluation report…')}>Export</Button>
          </div>
        }
      />

      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {metrics.map((m, i) => (
          <motion.div key={m.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="text-center h-full">
              <div className={cn('mx-auto h-10 w-10 rounded-xl flex items-center justify-center mb-2',
                m.color === 'primary' && 'bg-primary-100 text-primary-600 dark:bg-primary-500/20',
                m.color === 'secondary' && 'bg-secondary-100 text-secondary-600 dark:bg-secondary-500/20',
                m.color === 'accent' && 'bg-accent-100 text-accent-600 dark:bg-accent-500/20',
                m.color === 'success' && 'bg-success-100 text-success-600 dark:bg-success-500/20',
                m.color === 'warning' && 'bg-warning-100 text-warning-600 dark:bg-warning-500/20',
              )}>
                <m.icon className="h-5 w-5" />
              </div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-ink-400">{m.label}</p>
              <p className="text-2xl font-bold text-ink-900 dark:text-ink-50 mt-1">
                {typeof m.value === 'number' ? m.value.toFixed(3) : '0.000'}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="ROC Curve" description="True positive vs false positive rate">
          {rocCurve.length > 0 ? (
            <LineChartCard data={rocCurve} xKey="fpr" lines={[{ key: 'tpr', name: 'ROC', color: '#2563eb' }]} />
          ) : (
            <div className="h-64 flex items-center justify-center text-ink-400 text-sm">ROC data not available for this model</div>
          )}
        </ChartCard>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-ink-900 dark:text-ink-50">Confusion Matrix</h3>
            {cm.length > 0 && (
              <Badge variant={cm.length > 8 ? 'warning' : 'primary'}>
                {cm.length} Classes
              </Badge>
            )}
          </div>

          {cm.length > 0 ? (
             <div className="space-y-4">
               <div className="overflow-x-auto pb-4 -mx-6 px-6">
                 <div
                   className="grid gap-1 min-w-max"
                   style={{
                     gridTemplateColumns: `repeat(${cm[0].length}, minmax(${cm.length > 10 ? '80px' : '120px'}, 1fr))`
                   }}
                 >
                   {cm.map((row: any[], i: number) => (
                     row.map((val: number, j: number) => (
                       <div key={`${i}-${j}`} className={cn(
                         "p-4 md:p-6 rounded-xl text-center font-bold text-lg border transition-all duration-200",
                         i === j
                          ? (val > 0 ? "bg-success-500/20 border-success-500/40 text-success-700 dark:text-success-300" : "bg-success-500/5 border-success-500/10 text-success-700/40 dark:text-success-400/30")
                          : (val > 0 ? "bg-danger-500/10 border-danger-500/20 text-danger-700 dark:text-danger-400" : "bg-ink-50 dark:bg-ink-800/40 border-ink-100 dark:border-ink-700 text-ink-400/30")
                       )}>
                         <span className="block">{val}</span>
                         <p className="text-[8px] md:text-[10px] font-normal uppercase tracking-widest mt-1 opacity-60">
                           {i === j ? 'Correct' : 'Error'}
                         </p>
                       </div>
                     ))
                   ))}
                 </div>
               </div>
               <div className="flex items-center justify-center gap-6 text-[10px] text-ink-400 uppercase tracking-widest font-medium border-t border-ink-100 dark:border-ink-800 pt-4">
                 <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-sm bg-success-500/20 border border-success-500/40"></div>
                   <span>Actual Correct</span>
                 </div>
                 <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-sm bg-danger-500/10 border border-danger-500/20"></div>
                   <span>Prediction Error</span>
                 </div>
               </div>
               <p className="text-center text-[10px] text-ink-400 italic">Rows: Actual Class | Columns: Predicted Class</p>
             </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-ink-400 text-sm border-2 border-dashed border-ink-100 dark:border-ink-800 rounded-2xl">
              Matrix not available for this model type
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-1">
        <ChartCard title="Feature Importance" description="Relative weight of input features in model decisions">
          {featureImportance.length > 0 ? (
            <BarChartCard
              data={featureImportance}
              xKey="feature"
              bars={[{ key: 'importance', name: 'Importance', color: '#7c3aed' }]}
              layout="vertical"
            />
          ) : (
            <div className="h-40 flex items-center justify-center text-ink-400 text-sm">Feature importance not available for this algorithm</div>
          )}
        </ChartCard>
      </div>

      {model && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-warning-500" />
              <h3 className="font-bold text-ink-900 dark:text-ink-50">Model Summary</h3>
            </div>
            <Badge variant="primary">{model.algorithm}</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Model Name', model.name], ['Version', `v${model.version || 1}`], ['Task Type', model.type || 'N/A'], ['Algorithm', model.algorithm || 'N/A'],
              ['Accuracy', ((metricsData.accuracy || 0) * 100).toFixed(1) + '%'], ['F1 Score', (metricsData.f1_score || 0).toFixed(3)],
              ['Precision', (metricsData.precision || 0).toFixed(3)], ['Recall', (metricsData.recall || 0).toFixed(3)],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-4 border border-ink-100 dark:border-ink-700/50">
                <p className="text-[10px] text-ink-400 font-bold uppercase tracking-widest">{l}</p>
                <p className="text-sm font-bold text-ink-900 dark:text-ink-50 mt-1">{v}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
