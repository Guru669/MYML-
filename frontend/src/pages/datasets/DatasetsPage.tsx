import { useState, useRef, useEffect } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Upload, Trash2, Eye, FileText, Database,
  Grid3x3, List, X, FileUp,
} from 'lucide-react';
import { PageHeader, Card, Button, Badge, DataTable, Modal } from '../../components/ui';
import api from '../../services/api';
import { formatDate, cn } from '../../utils';

const ALLOWED_EXTENSIONS = ['.csv', '.json', '.xlsx', '.xls', '.tsv'];
const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500 MB

export default function DatasetsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<any | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [infoSidebar, setInfoSidebar] = useState<any | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [filterType] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDatasets = async () => {
    try {
      setLoading(true);
      // In a real app, you'd fetch by project. For now, fetching all datasets for the user.
      const res = await api.get('/datasets/project/all');
      setData(res.data);
    } catch (err) {
      console.error('Failed to fetch datasets', err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  const onDelete = async (ds: any) => {
    try {
      await api.delete(`/datasets/${ds._id}`);
      setData((p) => p.filter((d) => d._id !== ds._id));
      toast.success(`${ds.name} deleted`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to delete dataset');
    }
  };

  const handleUpload = async (event: any) => {
    let file: File | undefined;
    if (event.target?.files) {
      file = event.target.files[0];
    } else if (event.dataTransfer?.files) {
      file = event.dataTransfer.files[0];
    }

    if (!file) return;

    const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      toast.error(`Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('File is too large. Maximum size is 500 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);
    // Placeholder projectId since we might not have one active
    formData.append('projectId', '6489f6f6f6f6f6f6f6f6f6f6');

    try {
      await api.post('/datasets/upload', formData, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setUploadProgress(percentCompleted);
        },
      });
      toast.success('Dataset uploaded successfully');
      setUploadOpen(false);
      fetchDatasets();
    } catch (err: any) {
      const serverMsg = err.response?.data?.error || err.response?.data?.message;
      toast.error(serverMsg || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const fetchPreview = async (ds: any) => {
    setPreview(ds);
    try {
      const res = await api.get('/datasets/preview', { params: { datasetId: ds._id } });
      setPreviewData(res.data.rows);
    } catch (err) {
      toast.error('Failed to fetch preview');
    }
  };

  const datasetsArray = Array.isArray(data) ? data : [];
  const filteredData = filterType === 'all' ? datasetsArray : datasetsArray.filter((d) => d.type === filterType);

  const columns: ColumnDef<any>[] = [
    {
      header: 'Dataset',
      accessorKey: 'name',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center text-primary-600">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-ink-900 dark:text-ink-50">{row.original.name}</p>
            <p className="text-xs text-ink-400">{row.original._id}</p>
          </div>
        </div>
      ),
    },
    { header: 'Rows', accessorKey: 'rowCount', cell: (i: any) => i.getValue() ? Number(i.getValue()).toLocaleString() : '-' },
    { header: 'Cols', accessorKey: 'columns', cell: (i: any) => {
      const v = i.getValue();
      if (Array.isArray(v)) return v.length;
      if (v && typeof v === 'object') return Object.keys(v).length;
      return '-';
    }},
    { header: 'Quality', accessorKey: 'qualityScore', cell: (i: any) => `${i.getValue() || 0}%` },
    { header: 'Created', accessorKey: 'createdAt', cell: (i: any) => i.getValue() ? formatDate(String(i.getValue())) : '-' },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setInfoSidebar(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-primary-600 transition" aria-label="Info"><FileText className="h-4 w-4" /></button>
          <button onClick={() => fetchPreview(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-primary-600 transition" aria-label="Preview"><Eye className="h-4 w-4" /></button>
          <button onClick={() => setDeleteTarget(row.original)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800 hover:text-danger-600 transition" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  }

  return (
    <div>
      <PageHeader
        title="Datasets"
        description="Upload, preview, and manage the datasets powering your models."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Datasets' }]}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-ink-200 dark:border-ink-700 overflow-hidden">
              <button onClick={() => setViewMode('list')} className={cn('p-2 transition', viewMode === 'list' ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/10' : 'text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800')} aria-label="List view"><List className="h-4 w-4" /></button>
              <button onClick={() => setViewMode('grid')} className={cn('p-2 transition', viewMode === 'grid' ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/10' : 'text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800')} aria-label="Grid view"><Grid3x3 className="h-4 w-4" /></button>
            </div>
            <Button leftIcon={<Upload className="h-4 w-4" />} onClick={() => setUploadOpen(true)}>Upload dataset</Button>
          </div>
        }
      />

      {/* Stat strip */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {[
          { label: 'Total datasets', value: datasetsArray.length, icon: Database, color: 'primary' },
          { label: 'Total rows', value: datasetsArray.reduce((s, d) => s + (d.rowCount || 0), 0).toLocaleString(), icon: FileText, color: 'accent' },
        ].map((s) => (
          <Card key={s.label} className="flex items-center gap-3">
            <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center shrink-0', s.color === 'primary' && 'bg-primary-100 text-primary-600 dark:bg-primary-500/20', s.color === 'success' && 'bg-success-100 text-success-600 dark:bg-success-500/20', s.color === 'warning' && 'bg-warning-100 text-warning-600 dark:bg-warning-500/20', s.color === 'accent' && 'bg-accent-100 text-accent-600 dark:bg-accent-500/20')}>
              <s.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-ink-500 truncate">{s.label}</p>
              <p className="text-lg font-bold text-ink-900 dark:text-ink-50">{s.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Grid or List view */}
      {viewMode === 'list' ? (
        <Card className="overflow-hidden">
          <DataTable
            data={filteredData}
            columns={columns}
            emptyTitle="No datasets yet"
            emptyDescription="Upload your first dataset to get started."
          />
        </Card>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredData.map((d, i) => (
            <motion.div
              key={d._id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card hover className="group cursor-pointer flex flex-col h-full">
                <div className="flex items-start justify-between mb-4" onClick={() => setInfoSidebar(d)}>
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center text-primary-600 shadow-sm group-hover:scale-110 transition-transform">
                    <Database className="h-6 w-6" />
                  </div>
                  <Badge variant="success" dot className="px-2 py-1">ready</Badge>
                </div>

                <div className="flex-1" onClick={() => setInfoSidebar(d)}>
                  <h3 className="font-bold text-ink-900 dark:text-ink-50 truncate text-lg tracking-tight" title={d.name}>
                    {d.name}
                  </h3>
                  <p className="text-[10px] sm:text-xs font-mono text-ink-400 mt-1 opacity-70">
                    {d._id.slice(0, 12)}... · {formatDate(d.createdAt)}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-2 text-center border border-transparent group-hover:border-ink-200 dark:group-hover:border-ink-700 transition-colors">
                      <p className="text-sm font-black text-ink-900 dark:text-ink-50 leading-none">{d.rowCount?.toLocaleString() || '-'}</p>
                      <p className="text-[9px] text-ink-400 uppercase tracking-widest font-bold mt-1.5">rows</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-2 text-center border border-transparent group-hover:border-ink-200 dark:group-hover:border-ink-700 transition-colors">
                      <p className="text-sm font-black text-ink-900 dark:text-ink-50 leading-none">{d.columns?.length || '-'}</p>
                      <p className="text-[9px] text-ink-400 uppercase tracking-widest font-bold mt-1.5">cols</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-2 text-center border border-transparent group-hover:border-ink-200 dark:group-hover:border-ink-700 transition-colors">
                      <p className={cn("text-sm font-black leading-none", (d.qualityScore || 0) > 80 ? "text-success-600" : "text-ink-900 dark:text-ink-50")}>
                        {d.qualityScore || 0}%
                      </p>
                      <p className="text-[9px] text-ink-400 uppercase tracking-widest font-bold mt-1.5">quality</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-1 group-hover:translate-y-0">
                  <Button size="sm" variant="outline" className="flex-1 rounded-xl" leftIcon={<Eye className="h-3.5 w-3.5" />} onClick={() => fetchPreview(d)}>Preview</Button>
                  <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => setInfoSidebar(d)} aria-label="Details"><FileText className="h-3.5 w-3.5" /></Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Upload modal */}
      <Modal open={uploadOpen} onClose={() => !uploading && setUploadOpen(false)} title="Upload dataset" description="Drag & drop or browse. Supported: CSV, JSON, XLSX, XLS, TSV." size="md"
        footer={uploading ? undefined : <><Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button></>}
      >
        {uploading ? (
          <div className="py-8 text-center">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center text-primary-600 mb-4">
              <FileUp className="h-8 w-8" />
            </div>
            <p className="font-semibold text-ink-900 dark:text-ink-50">Uploading dataset…</p>
            <div className="mt-4 mx-auto max-w-xs">
              <div className="h-2 rounded-full bg-ink-200 dark:bg-ink-700 overflow-hidden">
                <motion.div
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ duration: 0.2 }}
                  className="h-full rounded-full gradient-bg"
                />
              </div>
              <p className="mt-2 text-sm text-ink-400">{uploadProgress}% complete</p>
            </div>
          </div>
        ) : (
          <div
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleUpload(e); }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'rounded-2xl border-2 border-dashed p-10 text-center transition cursor-pointer',
              dragOver ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-ink-200 dark:border-ink-700 hover:border-primary-500',
            )}
          >
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleUpload} accept=".csv,.json,.xlsx,.xls,.tsv" />
            <div className="mx-auto h-12 w-12 rounded-2xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center text-primary-600 mb-3">
              <Upload className="h-6 w-6" />
            </div>
            <p className="font-semibold text-ink-900 dark:text-ink-50">{dragOver ? 'Drop to upload' : 'Drop your file here'}</p>
            <p className="text-sm text-ink-500 mt-1">or click to browse · Max 500 MB</p>
          </div>
        )}
      </Modal>

      {/* Preview modal */}
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name} description={preview ? `${preview.rowCount?.toLocaleString()} rows · ${preview.columns?.length} columns` : ''} size="xl">
        {preview && previewData.length > 0 && (
          <div className="space-y-4">
             <div className="overflow-x-auto rounded-xl border border-ink-200 dark:border-ink-700">
              <table className="w-full text-sm">
                <thead className="bg-ink-50 dark:bg-ink-800/60">
                  <tr>{Object.keys(previewData[0]).map((k) => <th key={k} className="px-3 py-2 text-left font-semibold text-ink-500">{k}</th>)}</tr>
                </thead>
                <tbody>
                  {previewData.map((row, i) => (
                    <tr key={i} className="border-t border-ink-100 dark:border-ink-800">
                      {Object.values(row).map((v, j) => <td key={j} className="px-3 py-2 text-ink-700 dark:text-ink-200">{String(v)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Info sidebar */}
      <AnimatePresence>
        {infoSidebar && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setInfoSidebar(null)} className="fixed inset-0 z-40 bg-ink-950/40 backdrop-blur-sm" />
            <motion.div initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-96 bg-white dark:bg-ink-900 shadow-2xl p-4 overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-lg">{infoSidebar.name}</h3>
                <button onClick={() => setInfoSidebar(null)}><X className="h-5 w-5"/></button>
              </div>
              <div className="space-y-4">
                <div className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-4">
                   <p className="text-xs text-ink-400">Quality Score</p>
                   <p className="text-xl font-bold text-success-600">{infoSidebar.qualityScore}%</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                   <div className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-3">
                      <p className="text-xs text-ink-400">Rows</p>
                      <p className="font-bold">{infoSidebar.rowCount?.toLocaleString()}</p>
                   </div>
                   <div className="rounded-xl bg-ink-50 dark:bg-ink-800/60 p-3">
                      <p className="text-xs text-ink-400">Columns</p>
                      <p className="font-bold">{infoSidebar.columns?.length}</p>
                   </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete dataset" size="sm"
        footer={<><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={() => deleteTarget && onDelete(deleteTarget)}>Delete</Button></>}
      >
        <p className="text-sm text-ink-600 dark:text-ink-300">Are you sure you want to delete <span className="font-semibold">{deleteTarget?.name}</span>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
