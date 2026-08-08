import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Wand2, Play, RotateCcw, Sparkles, Lightbulb, Eraser, Binary, Scaling, Split, Loader2, Database
} from 'lucide-react';
import { PageHeader, Card, Button, Select, Badge, EmptyState } from '../../components/ui';
import api from '../../services/api';
import { cn } from '../../utils';

const steps = [
  { id: 'missing', label: 'Missing Values', icon: Eraser, desc: 'Impute or drop missing data points.' },
  { id: 'encoding', label: 'Encoding', icon: Binary, desc: 'Convert categorical to numeric.' },
  { id: 'scaling', label: 'Scaling', icon: Scaling, desc: 'Normalize feature ranges.' },
  { id: 'split', label: 'Train/Test Split', icon: Split, desc: 'Partition data for training.' },
];

export default function PreprocessingPage() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [active, setActive] = useState('missing');
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const [config] = useState<Record<string, any>>({
    drop_missing: false,
    fill_missing: true,
    scaler: 'standard'
  });

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await api.get('/datasets/project/all');
        setDatasets(res.data);
        if (res.data.length > 0) {
          setDatasetId(res.data[0]._id);
        }
      } catch (err) {
        toast.error('Could not load datasets');
      } finally {
        setLoading(false);
      }
    };
    fetchDatasets();
  }, []);

  useEffect(() => {
    if (datasetId && datasets.length > 0) {
      const ds = datasets.find(d => d._id === datasetId);
      if (!ds || !ds.filePath) return;

      const fetchPreview = async () => {
        setPreviewLoading(true);
        try {
          const res = await api.get(`/preprocessing/preview`, {
            params: { file_path: ds.filePath }
          });
          setPreview(res.data);
        } catch (err) {
          console.error('Failed to load preprocessing preview:', err);
        } finally {
          setPreviewLoading(false);
        }
      };
      fetchPreview();
    }
  }, [datasetId, datasets]);

  const runPipeline = async () => {
    if (!datasetId) return;

    const tid = toast.loading('Applying kernel transformations...');
    try {
      await api.post('/preprocessing/apply', {
        projectId: 'all',
        datasetId,
        config
      });
      toast.success('New preprocessed dataset generated', { id: tid });
    } catch (err) {
      toast.error('Pipeline execution failed', { id: tid });
    }
  };

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  if (datasets.length === 0) return <EmptyState title="No Source Data" description="Upload a dataset to build your preprocessing pipeline." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Preprocessing Kernel"
        description="Clean, transform, and normalize raw datasets using optimized scikit-learn pipelines."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Preprocessing' }]}
        actions={
          <div className="flex items-center gap-3">
             <Select
              options={datasets.map((d) => ({ value: d._id, label: d.name }))}
              value={datasetId}
              onChange={(e) => setDatasetId(e.target.value)}
              className="w-64"
            />
            <Button variant="outline" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => setApplied({})}>Reset</Button>
            <Button leftIcon={<Play className="h-4 w-4" />} onClick={runPipeline}>Run Pipeline</Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {steps.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setActive(s.id)}
            className={cn(
              'group relative overflow-hidden rounded-3xl border p-5 text-left transition-all duration-300',
              active === s.id ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-500/5 shadow-md' : 'border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-900',
            )}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-ink-400">Step 0{i + 1}</span>
              {applied[s.id] && <Badge variant="success" dot>Active</Badge>}
            </div>
            <div className="flex items-center gap-3">
              <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center transition-colors', active === s.id ? 'bg-primary-500 text-white' : 'bg-ink-50 dark:bg-ink-800 text-ink-400')}>
                <s.icon className="h-5 w-5" />
              </div>
              <p className="font-bold text-ink-900 dark:text-ink-50">{s.label}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <div className="flex items-center gap-2 mb-6">
              <Wand2 className="h-5 w-5 text-primary-600" />
              <h3 className="font-bold uppercase tracking-tight text-sm">Transformer Config: {active.toUpperCase()}</h3>
            </div>

            {previewLoading ? (
              <div className="py-12 text-center text-ink-400"><Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" /><p className="text-xs uppercase font-bold tracking-widest">Analyzing Tensors...</p></div>
            ) : preview ? (
              <div className="space-y-4">
                {active === 'missing' && (
                  <div className="space-y-3">
                    {Object.entries(preview.missing_values).filter(([, v]) => (v as number) > 0).map(([col, count]) => (
                      <div key={col} className="p-4 rounded-2xl border border-ink-100 dark:border-ink-800">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-sm">{col}</span>
                          <Badge variant="warning" className="font-black text-[10px]">{String(count)} NAN</Badge>
                        </div>
                        <Select options={[{value: 'mean', label: 'Mean Imputation'}, {value: 'median', label: 'Median Imputation'}, {value: 'drop', label: 'Drop Rows'}]} defaultValue="mean" />
                      </div>
                    ))}
                    {Object.values(preview.missing_values).every(v => v === 0) && <p className="text-center py-8 text-ink-400 text-sm italic">No missing values detected.</p>}
                  </div>
                )}

                {active === 'encoding' && (
                  <div className="space-y-3">
                    {Object.entries(preview.categorical_info).map(([col, n]) => (
                      <div key={col} className="p-4 rounded-2xl border border-ink-100 dark:border-ink-800">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-sm">{col}</span>
                          <Badge variant="neutral" className="text-[10px]">{String(n)} CLASSES</Badge>
                        </div>
                        <Select options={[{value: 'onehot', label: 'One-Hot'}, {value: 'label', label: 'Label Encoder'}]} defaultValue="onehot" />
                      </div>
                    ))}
                  </div>
                )}

                {active === 'scaling' && (
                  <div className="space-y-3">
                    {preview.numeric_columns.map((col: string) => (
                      <div key={col} className="p-4 rounded-2xl border border-ink-100 dark:border-ink-800 flex items-center justify-between">
                         <span className="font-bold text-sm">{col}</span>
                         <div className="w-48"><Select options={[{value: 'standard', label: 'Standard'}, {value: 'minmax', label: 'MinMax'}]} defaultValue="standard" /></div>
                      </div>
                    ))}
                  </div>
                )}

                {active === 'split' && (
                  <div className="space-y-6 p-2">
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-ink-400"><span>Training Split</span><span>80%</span></div>
                      <div className="h-3 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden"><div className="h-full gradient-bg w-[80%]" /></div>
                    </div>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" defaultChecked className="h-5 w-5 rounded-lg border-ink-300 text-primary-600" />
                      <span className="text-sm font-medium">Shuffle before partitioning</span>
                    </label>
                  </div>
                )}

                <Button className="w-full py-4 mt-4" onClick={() => { setApplied({...applied, [active]: true}); toast.success('Transformer active'); }}>
                  Stage Step 0{steps.findIndex(s => s.id === active) + 1}
                </Button>
              </div>
            ) : <p className="text-center py-12 text-ink-400">Select a dataset to begin configuration.</p>}
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <Card className="bg-ink-950 border-ink-800">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="h-5 w-5 text-accent-500" />
              <h3 className="font-bold text-white uppercase tracking-tight text-sm">AI Intelligent Suggestions</h3>
            </div>
            <div className="grid gap-3">
              {preview?.suggestions?.map((s: any, i: number) => (
                <div key={i} className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div className="h-8 w-8 rounded-xl bg-accent-500/20 flex items-center justify-center text-accent-400 shrink-0"><Lightbulb className="h-4 w-4" /></div>
                  <div>
                    <p className="text-[10px] font-black text-accent-500 uppercase tracking-widest mb-1">{s.step}</p>
                    <p className="text-xs text-ink-200 leading-relaxed">{s.suggestion}</p>
                  </div>
                </div>
              ))}
              {!previewLoading && !preview?.suggestions?.length && <p className="text-center py-8 text-ink-500 text-sm italic">No automated optimizations found for this buffer.</p>}
            </div>
          </Card>

          <Card className="min-h-[300px] flex flex-col justify-center items-center text-center border-dashed">
            <Database className="h-12 w-12 text-ink-200 mb-4 opacity-20" />
            <h4 className="text-lg font-bold text-ink-900 dark:text-ink-50">Preview Engine Active</h4>
            <p className="text-sm text-ink-400 max-w-sm mt-2">Stage transformers to see a simulated output of your pipeline across the first 100 rows of your dataset.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
