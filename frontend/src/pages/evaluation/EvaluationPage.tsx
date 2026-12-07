import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Target, TrendingUp, Download, Trophy, Loader2, AlertCircle, ShieldAlert, CheckCircle, FileText, FileSpreadsheet, Table } from 'lucide-react';
import { PageHeader, Card, Button, Badge, Select, ChartCard, LineChartCard, BarChartCard, EmptyState, Dropdown, DropdownItem } from '../../components/ui';
import api from '../../services/api';
import { cn, exportToPDF, exportToDoc, exportToCSV } from '../../utils';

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
    { label: 'MAE', value: metricsData.mae, color: 'primary', icon: Target },
    { label: 'MSE', value: metricsData.mse, color: 'secondary', icon: TrendingUp },
    { label: 'RMSE', value: metricsData.rmse, color: 'accent', icon: Target },
    { label: 'R² Score', value: metricsData.r2_score, color: 'success', icon: TrendingUp },
  ].filter(m => m.value !== undefined);

  const rocCurve = metricsData.roc_curve ?
    metricsData.roc_curve.fpr.map((fpr: number, i: number) => ({ fpr, tpr: metricsData.roc_curve.tpr[i] })) :
    [];

  const featureImportance = metricsData.feature_importance ?
    Object.entries(metricsData.feature_importance).map(([feature, importance]) => ({ feature, importance: Number(importance) })) :
    [];

  const cm = metricsData.confusion_matrix || [];

  const handleExport = (format: 'pdf' | 'doc' | 'csv') => {
    if (!model) return toast.error('No model selected');

    const cleanMetrics: Record<string, string | number> = {};
    metrics.forEach(m => {
      cleanMetrics[m.label] = typeof m.value === 'number' ? Number(m.value.toFixed(4)) : m.value;
    });

    if (format === 'csv') {
      const rows = Object.entries(cleanMetrics).map(([k, v]) => [k, v]);
      exportToCSV(`${model.name}_Evaluation_Metrics`, ['Metric', 'Value'], rows);
      toast.success(`Exported ${model.name} metrics as CSV`);
      return;
    }

    const sections = [
      {
        title: 'Model Summary',
        type: 'kv' as const,
        data: {
          'Model Name': model.name,
          'Algorithm': model.algorithm || 'N/A',
          'Task Type': model.type || 'N/A',
          'Version': `v${model.version || 1}`,
          'Model ID': model._id
        }
      },
      {
        title: 'Evaluation Metrics',
        type: 'kv' as const,
        data: cleanMetrics
      }
    ];

    if (metricsData.audit) {
      sections.push({
        title: 'AI Reliability & Integrity Audit',
        type: 'kv' as const,
        data: {
          'Health Score': `${metricsData.audit.health_score}/100`,
          'Audit Status': String(metricsData.audit.status).toUpperCase(),
          'Total Findings': metricsData.audit.findings?.length || 0
        }
      });
    }

    if (format === 'pdf') {
      exportToPDF(`${model.name}_Evaluation`, `Model Evaluation Report: ${model.name}`, `Algorithm: ${model.algorithm}`, sections);
      toast.success(`Exported PDF report for ${model.name}`);
    } else {
      exportToDoc(`${model.name}_Evaluation`, `Model Evaluation Report: ${model.name}`, `Algorithm: ${model.algorithm}`, sections);
      toast.success(`Exported Word DOC report for ${model.name}`);
    }
  };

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
            <Dropdown
              trigger={
                <Button variant="outline" leftIcon={<Download className="h-4 w-4" />}>Export Report</Button>
              }
            >
              <DropdownItem onClick={() => handleExport('pdf')}>
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-danger-500" />
                  <span>Export PDF Document</span>
                </div>
              </DropdownItem>
              <DropdownItem onClick={() => handleExport('doc')}>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-primary-500" />
                  <span>Export Word DOC</span>
                </div>
              </DropdownItem>
              <DropdownItem onClick={() => handleExport('csv')}>
                <div className="flex items-center gap-2">
                  <Table className="h-3.5 w-3.5 text-success-500" />
                  <span>Export Metrics CSV</span>
                </div>
              </DropdownItem>
            </Dropdown>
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

      {model && metricsData.audit && (
        <Card className="border-t-4 border-t-primary-500">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary-600" />
              <h3 className="font-bold text-ink-900 dark:text-ink-50">AI Reliability Audit</h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[10px] text-ink-400 font-bold uppercase">Health Score</p>
                <p className={cn("text-xl font-black",
                  metricsData.audit.health_score > 80 ? "text-success-600" :
                  metricsData.audit.health_score > 60 ? "text-warning-600" : "text-danger-600"
                )}>
                  {metricsData.audit.health_score}/100
                </p>
              </div>
              <Badge variant={
                metricsData.audit.status === 'healthy' ? 'success' :
                metricsData.audit.status === 'warning' ? 'warning' : 'danger'
              }>
                {metricsData.audit.status.toUpperCase()}
              </Badge>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {metricsData.audit.findings.length > 0 ? (
              metricsData.audit.findings.map((finding: any, i: number) => (
                <div key={i} className={cn(
                  "p-4 rounded-2xl border flex gap-3",
                  finding.severity === 'critical' ? "bg-danger-500/5 border-danger-500/20" :
                  finding.severity === 'high' ? "bg-warning-500/5 border-warning-500/20" : "bg-ink-50 dark:bg-ink-800/40 border-ink-100 dark:border-ink-700"
                )}>
                  <div className={cn(
                    "h-8 w-8 rounded-lg shrink-0 flex items-center justify-center",
                    finding.severity === 'critical' ? "bg-danger-100 text-danger-600" :
                    finding.severity === 'high' ? "bg-warning-100 text-warning-600" : "bg-primary-100 text-primary-600"
                  )}>
                    <AlertCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-ink-900 dark:text-ink-50">{finding.category}</p>
                    <p className="text-xs text-ink-500 mt-1">{finding.message}</p>
                    <p className="text-[10px] text-ink-400 font-mono mt-2 bg-white/50 dark:bg-black/20 p-1.5 rounded-lg border border-black/5">
                      {finding.details}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-8 flex flex-col items-center justify-center text-ink-400">
                <CheckCircle className="h-10 w-10 mb-2 text-success-500" />
                <p className="font-bold">No issues detected</p>
                <p className="text-xs">Your model passed all reliability and fairness checks.</p>
              </div>
            )}
          </div>
        </Card>
      )}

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
              ['Accuracy / Metric', metricsData.accuracy !== undefined ? ((metricsData.accuracy * 100).toFixed(1) + '%') : metricsData.r2_score !== undefined ? `R² = ${metricsData.r2_score.toFixed(3)}` : 'N/A'],
              ['Primary Metric', metricsData.f1_score !== undefined ? `F1 = ${metricsData.f1_score.toFixed(3)}` : metricsData.rmse !== undefined ? `RMSE = ${metricsData.rmse.toFixed(3)}` : 'N/A'],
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
