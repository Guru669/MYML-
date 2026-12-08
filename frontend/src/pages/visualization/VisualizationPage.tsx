import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  BarChart2, ScatterChart, Grid3x3, LineChart as LineIcon,
  Maximize2, Download, X, ZoomIn, ZoomOut, Star, Loader2, AlertCircle
} from 'lucide-react';
import { PageHeader, Card, Select, BarChartCard, ScatterChartCard, LineChartCard, Button, Badge, EmptyState } from '../../components/ui';
import api from '../../services/api';
import { cn, exportToCSV, exportToDoc } from '../../utils';

const chartTypes = [
  { id: 'histogram', label: 'Distribution', icon: BarChart2 },
  { id: 'scatter', label: 'Scatter Plot', icon: ScatterChart },
  { id: 'heatmap', label: 'Correlation', icon: Grid3x3 },
  { id: 'line', label: 'Trends', icon: LineIcon },
];

function Heatmap({ data }: { data: any[] }) {
  if (!data || data.length === 0) return null;
  const features = data.map((r) => r.feature);
  const color = (v: number) => {
    if (v >= 0.8) return 'bg-primary-600 text-white';
    if (v >= 0.4) return 'bg-primary-400 text-white';
    if (v >= 0.1) return 'bg-primary-200 text-ink-700 dark:text-ink-200';
    if (v <= -0.3) return 'bg-danger-400 text-white';
    return 'bg-ink-100 dark:bg-ink-800 text-ink-600 dark:text-ink-300';
  };
  return (
    <div className="overflow-x-auto max-h-[500px] custom-scrollbar">
      <table className="w-full text-[10px] text-center border-separate border-spacing-1">
        <thead>
          <tr>
            <th className="p-2"></th>
            {features.map((f) => <th key={f} className="p-2 font-bold text-ink-500 uppercase tracking-tighter truncate max-w-[60px]">{f}</th>)}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.feature}>
              <td className="p-2 font-bold text-ink-500 uppercase tracking-tighter text-left truncate max-w-[80px]">{row.feature}</td>
              {features.map((f) => (
                <td key={f} className="p-0.5">
                  <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center font-black', color(row[f]))}>
                    {row[f]?.toFixed(1)}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function VisualizationPage() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [activeType, setActiveType] = useState('heatmap');
  const [chartData, setChartData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [saved, setSaved] = useState<any[]>([]);

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await api.get('/datasets/project/all');
        setDatasets(res.data);
        if (res.data.length > 0) {
          setDatasetId(res.data[0]._id);
        }
      } catch (err) {
        toast.error('Failed to load datasets');
      } finally {
        setLoading(false);
      }
    };
    fetchDatasets();
  }, []);

  useEffect(() => {
    if (datasetId) {
      const fetchChart = async () => {
        setChartLoading(true);
        try {
          const res = await api.get(`/visualization/data/${datasetId}`, {
            params: { type: activeType }
          });
          const payload = res.data?.data || res.data;
          setChartData(payload);
        } catch (err) {
          const message = axios.isAxiosError(err)
            ? err.response?.data?.error || err.response?.data?.detail || err.message
            : err instanceof Error ? err.message : 'Visualization engine failed for this set';
          toast.error(message);
          setChartData(null);
        } finally {
          setChartLoading(false);
        }
      };
      fetchChart();
    }
  }, [datasetId, activeType]);

  const saveChart = () => {
    const ds = datasets.find(d => d._id === datasetId);
    const newSaved = {
      id: Date.now(),
      name: `${activeType.toUpperCase()} - ${ds.name}`,
      type: activeType,
      datasetName: ds.name,
      createdAt: new Date().toISOString()
    };
    setSaved([newSaved, ...saved]);
    toast.success('Visual artifact pinned to workspace');
  };

  const exportChartData = () => {
    if (!chartData) return toast.error('No visualization data loaded');
    const selectedDataset = datasets.find(d => d._id === datasetId);

    if (activeType === 'histogram' && Array.isArray(chartData)) {
      const rows = chartData.map((r: any) => [r.bin || r.x || '', r.count || r.y || 0]);
      exportToCSV(`${selectedDataset?.name || 'Chart'}_Distribution`, ['Bin / Value', 'Frequency'], rows);
      toast.success('Exported distribution data as CSV');
    } else if (activeType === 'heatmap' && Array.isArray(chartData)) {
      const features = chartData.map((r: any) => r.feature);
      const headers = ['Feature', ...features];
      const rows = chartData.map((row: any) => [row.feature, ...features.map((f: string) => row[f])]);
      exportToCSV(`${selectedDataset?.name || 'Chart'}_Correlation_Matrix`, headers, rows);
      toast.success('Exported correlation matrix as CSV');
    } else {
      exportToDoc(`${selectedDataset?.name || 'Chart'}_Visualization_Report`, `Analytics Report: ${selectedDataset?.name}`, `Chart Type: ${activeType}`, [
        {
          title: 'Visualization Details',
          type: 'kv',
          data: {
            'Dataset': selectedDataset?.name || datasetId,
            'Chart Type': activeType,
            'Timestamp': new Date().toLocaleString()
          }
        }
      ]);
      toast.success('Exported visualization report as Word DOC');
    }
  };

  const renderChart = (isLarge = false) => {
    if (chartLoading) return <div className="h-64 flex flex-col items-center justify-center text-primary-500"><Loader2 className="h-10 w-10 animate-spin mb-2" /><p className="text-xs font-bold uppercase tracking-widest">Processing Tensors...</p></div>;
    if (!chartData || (Array.isArray(chartData) && chartData.length === 0)) return <div className="h-64 flex flex-col items-center justify-center text-ink-300"><AlertCircle className="h-10 w-10 mb-2" /><p>No valid data for this view</p></div>;

    if (activeType === 'histogram') return <BarChartCard data={chartData} xKey="bin" bars={[{ key: 'count', name: 'Frequency', color: '#2563eb' }]} height={isLarge ? 500 : 350} />;
    if (activeType === 'scatter') return <ScatterChartCard data={chartData} xKey="x" yKey="y" height={isLarge ? 500 : 350} />;
    if (activeType === 'heatmap') return <Heatmap data={chartData} />;
    if (activeType === 'line') return <LineChartCard data={chartData} xKey="x" lines={[{ key: 'y', name: 'Value', color: '#7c3aed' }]} height={isLarge ? 500 : 350} />;
    return null;
  };

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="h-10 w-10 animate-spin text-primary-600" /></div>;
  if (datasets.length === 0) return <EmptyState title="Repository Empty" description="Upload datasets to begin visual exploration." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visual Intelligence"
        description="High-fidelity statistical visualizations generated directly from your dataset clusters."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Visualization' }]}
        actions={
          <div className="flex items-center gap-3">
            <Select
              options={datasets.map((d) => ({ value: d._id, label: d.name }))}
              value={datasetId}
              onChange={(e) => setDatasetId(e.target.value)}
              className="w-64"
            />
            <Button variant="outline" leftIcon={<Star className="h-4 w-4" />} onClick={saveChart}>Pin View</Button>
            <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={exportChartData}>Export</Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {chartTypes.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveType(c.id)}
            className={cn(
              'group relative overflow-hidden rounded-3xl border p-4 sm:p-6 text-left transition-all duration-300',
              activeType === c.id
                ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-500/5 shadow-lg'
                : 'border-ink-100 dark:border-ink-800 hover:border-ink-300 bg-white dark:bg-ink-900',
            )}
          >
            <div className={cn('h-10 w-10 sm:h-12 sm:w-12 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 shadow-sm group-hover:scale-110 transition-transform', activeType === c.id ? 'bg-primary-500 text-white' : 'bg-ink-50 dark:bg-ink-800 text-ink-400')}>
              <c.icon className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <span className={cn('text-[10px] sm:text-xs md:text-sm font-black uppercase tracking-tight block truncate', activeType === c.id ? 'text-ink-900 dark:text-ink-50' : 'text-ink-500')}>{c.label}</span>
          </button>
        ))}
      </div>

      <Card className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight text-ink-900 dark:text-ink-50">
              {chartTypes.find(c => c.id === activeType)?.label} Engine
            </h3>
            <p className="text-xs font-bold text-ink-400 uppercase tracking-[0.2em] mt-1">Live Processing Buffer</p>
          </div>
          <div className="flex items-center gap-2 bg-ink-50 dark:bg-ink-800/50 p-1 rounded-xl">
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="p-2 hover:bg-white dark:hover:bg-ink-700 rounded-lg transition"><ZoomOut className="h-4 w-4" /></button>
            <span className="text-[10px] font-black w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="p-2 hover:bg-white dark:hover:bg-ink-700 rounded-lg transition"><ZoomIn className="h-4 w-4" /></button>
            <button onClick={() => setFullscreen(true)} className="p-2 hover:bg-white dark:hover:bg-ink-700 rounded-lg transition"><Maximize2 className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="relative min-h-[400px] flex items-center justify-center overflow-hidden rounded-3xl border border-ink-100 dark:border-ink-800 bg-ink-50/20">
          <div style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s' }} className="w-full">
            {renderChart()}
          </div>
        </div>
      </Card>

      {/* Saved artifacts */}
      {saved.length > 0 && (
        <Card className="bg-ink-50/50 dark:bg-ink-800/20 border-dashed">
          <div className="flex items-center gap-3 mb-6">
            <Star className="h-5 w-5 text-warning-500" />
            <h3 className="font-black uppercase tracking-tight text-sm">Pinned Workspace Views</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {saved.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl bg-white dark:bg-ink-900 border border-ink-100 dark:border-ink-800 shadow-sm">
                 <Badge variant="primary" className="mb-2 text-[8px] uppercase tracking-[0.2em]">{s.type}</Badge>
                 <p className="font-bold text-sm truncate">{s.name}</p>
                 <p className="text-[10px] text-ink-400 mt-1 uppercase">{s.datasetName}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Fullscreen view */}
      <AnimatePresence>
        {fullscreen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-ink-950/95 backdrop-blur-md flex flex-col p-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{chartTypes.find(c => c.id === activeType)?.label} Max Fidelity</h2>
              <button onClick={() => setFullscreen(false)} className="h-12 w-12 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"><X className="h-6 w-6" /></button>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden">
               <div style={{ transform: `scale(${zoom})`, width: '100%' }}>{renderChart(true)}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
