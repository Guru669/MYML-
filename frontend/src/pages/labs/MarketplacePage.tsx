import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, ShieldCheck, Store } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Card, PageHeader } from '../../components/ui';
import api from '../../services/api';

interface ModelOption {
  _id: string;
  name: string;
  algorithm?: string;
  type?: string;
}

interface MarketplaceListing {
  _id: string;
  modelId?: string;
  name: string;
  description: string;
  algorithm?: string;
  taskType?: string;
  version?: number;
  visibility: 'private' | 'public';
  artifact: { sha256: string; sizeBytes: number; integrityStatus: 'verified' | 'mismatch' };
  createdAt: string;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { error?: unknown; detail?: unknown } } }).response;
    if (typeof response?.data?.error === 'string') return response.data.error;
    if (typeof response?.data?.detail === 'string') return response.data.detail;
  }
  return error instanceof Error ? error.message : 'Marketplace operation failed';
}

export default function MarketplacePage() {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [modelId, setModelId] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [actingOnListing, setActingOnListing] = useState('');

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [modelResponse, listingResponse] = await Promise.all([
        api.get('/models'),
        api.get('/marketplace')
      ]);
      const nextModels = Array.isArray(modelResponse.data) ? modelResponse.data : [];
      setModels(nextModels);
      setListings(Array.isArray(listingResponse.data) ? listingResponse.data : []);
      setModelId(current => current || nextModels[0]?._id || '');
    } catch (error) {
      console.error('Failed to load marketplace:', error);
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const createListing = async () => {
    if (!modelId) {
      toast.error('Select an owned model first');
      return;
    }
    setCreating(true);
    try {
      await api.post('/marketplace', { modelId, description });
      setDescription('');
      await loadWorkspace();
      toast.success('Private listing created after artifact integrity verification');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const updateVisibility = async (listing: MarketplaceListing) => {
    setActingOnListing(listing._id);
    try {
      const visibility = listing.visibility === 'public' ? 'private' : 'public';
      await api.patch(`/marketplace/${listing._id}/visibility`, { visibility });
      await loadWorkspace();
      toast.success(visibility === 'public' ? 'Listing published' : 'Listing made private');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActingOnListing('');
    }
  };

  const verifyListing = async (listing: MarketplaceListing) => {
    setActingOnListing(listing._id);
    try {
      const response = await api.post(`/marketplace/${listing._id}/verify`);
      await loadWorkspace();
      toast[response.data.matches ? 'success' : 'error'](
        response.data.matches
          ? 'Artifact integrity verified'
          : 'Artifact changed; listing was made private'
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActingOnListing('');
    }
  };

  const exportMetadata = async (listing: MarketplaceListing) => {
    setActingOnListing(listing._id);
    try {
      const response = await api.get(`/marketplace/${listing._id}/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'myml-marketplace-metadata.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActingOnListing('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Marketplace"
        description="Publish owner-controlled model metadata with artifact integrity checks and private-by-default listings."
        breadcrumbs={[{ label: 'Labs' }, { label: 'Model Marketplace' }]}
        actions={<Button variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadWorkspace()}>Refresh</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-primary-500/10 p-3 text-primary-600 dark:text-primary-300"><Store className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-ink-900 dark:text-ink-50">Create a private listing</h2>
              <p className="text-sm text-ink-500">The model file is hashed but never loaded or distributed.</p>
            </div>
          </div>
          {loading ? <p className="text-sm text-ink-500">Loading owned models…</p> : (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-ink-700 dark:text-ink-300">
                Owned model
                <select value={modelId} onChange={event => setModelId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60">
                  <option value="">Select a model</option>
                  {models.map(model => <option key={model._id} value={model._id}>{model.name} · {model.algorithm || model.type || 'model'}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-ink-700 dark:text-ink-300">
                Public description (optional)
                <textarea value={description} onChange={event => setDescription(event.target.value)} maxLength={2000} rows={4} placeholder="Describe the model and its intended use." className="mt-1.5 w-full rounded-xl border border-ink-200 bg-white/70 px-4 py-2.5 dark:border-ink-700 dark:bg-ink-900/60" />
                <span className="mt-1 block text-xs text-ink-400">{description.length}/2000</span>
              </label>
              <Button loading={creating} disabled={!models.length} onClick={() => void createListing()}>
                Create private listing
              </Button>
            </div>
          )}
          <div className="mt-5 flex gap-3 rounded-2xl border border-warning-400/30 bg-warning-400/5 p-4 text-sm text-ink-600 dark:text-ink-300">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-warning-500" />
            <p>Listings export safe metadata and a SHA-256 integrity value only. Pickle/joblib artifacts are never imported, downloaded, or automatically executed. Verification reads only the configured model-storage directory; URL strings are never fetched.</p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold text-ink-900 dark:text-ink-50">Marketplace listings</h2>
          {listings.length === 0 && <p className="text-sm text-ink-500">No listings are available. Create a private listing for one of your models.</p>}
          <div className="space-y-3">
            {listings.map(listing => {
              const isOwner = Boolean(listing.modelId);
              return (
                <article key={listing._id} className="rounded-xl border border-ink-200 p-4 dark:border-ink-700">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-medium">{listing.name}</h3>
                      <p className="text-xs text-ink-500">{listing.algorithm || 'Algorithm unspecified'} · {listing.taskType || 'task unspecified'} · v{listing.version ?? 1}</p>
                      {listing.description && <p className="mt-2 whitespace-pre-wrap text-sm text-ink-600 dark:text-ink-300">{listing.description}</p>}
                      <p className="mt-2 break-all text-[10px] text-ink-400">SHA-256 {listing.artifact.sha256} · {listing.artifact.sizeBytes} bytes · {listing.artifact.integrityStatus}</p>
                    </div>
                    <span className="rounded-lg bg-ink-100 px-2.5 py-1 text-xs dark:bg-ink-800">{listing.visibility}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {isOwner && (
                      <>
                        <Button size="sm" variant="outline" loading={actingOnListing === listing._id} onClick={() => void verifyListing(listing)}>Verify artifact</Button>
                        <Button size="sm" variant="outline" loading={actingOnListing === listing._id} onClick={() => void updateVisibility(listing)}>{listing.visibility === 'public' ? 'Make private' : 'Publish'}</Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" loading={actingOnListing === listing._id} leftIcon={<Download className="h-4 w-4" />} onClick={() => void exportMetadata(listing)}>Export metadata</Button>
                  </div>
                </article>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
