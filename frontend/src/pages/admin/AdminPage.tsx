import { useState, useEffect } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import toast from 'react-hot-toast';
import { Users, Database, Boxes, FileText, ScrollText, BarChart3, UserPlus, Ban, Check } from 'lucide-react';
import { PageHeader, Card, Button, Badge, DataTable, ChartCard, BarChartCard, PieChartCard } from '../../components/ui';
import { adminLogs, reports, type User } from '../../data/analytics';
import { datasets } from '../../data/datasets';
import { models } from '../../data/models';
import { predictionsByModel } from '../../data/dashboard';
import { formatRelative, cn } from '../../utils';
import api from '../../services/api';

const tabs = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'datasets', label: 'Datasets', icon: Database },
  { id: 'models', label: 'Models', icon: Boxes },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'logs', label: 'Logs', icon: ScrollText },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const roleVariant: Record<string, any> = { Admin: 'primary', Engineer: 'secondary', Viewer: 'neutral', user: 'neutral', admin: 'primary' };
const statusVariant: Record<string, any> = { active: 'success', invited: 'warning', suspended: 'danger' };
const logVariant: Record<string, any> = { INFO: 'primary', WARN: 'warning', ERROR: 'danger' };

export default function AdminPage() {
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5001';
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      setUsersError(null);
      const res = await api.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setUsersError('You do not have permission to view users. Admin access is required.');
      } else {
        console.warn('Failed to fetch users from backend', err);
        setUsersError(err.response?.data?.error || 'Failed to load users. Please try again later.');
      }
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleStatus = async (u: User) => {
    const next = u.status === 'active' ? 'suspended' : 'active';
    const previous = u.status;
    setUsers((p) => p.map((x) => (x.id === u.id ? { ...x, status: next } : x)));
    try {
      await api.patch(`/users/${u.id}/status`, { status: next });
      toast.success(`${u.name} ${next === 'active' ? 'activated' : 'suspended'}`);
    } catch (err: any) {
      setUsers((p) => p.map((x) => (x.id === u.id ? { ...x, status: previous } : x)));
      if (err.response?.status === 403) {
        toast.error('You do not have permission to modify users. Admin access is required.');
      } else {
        toast.error(err.response?.data?.error || 'Failed to update user status');
      }
    }
  };

  const userColumns: ColumnDef<User>[] = [
    {
      header: 'User', accessorKey: 'name',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.original.avatar ? (
            <img src={row.original.avatar.startsWith('http') ? row.original.avatar : `${apiBase}${row.original.avatar}`} alt={row.original.name} className="h-9 w-9 rounded-lg object-cover" />
          ) : (
            <div className="h-9 w-9 rounded-lg gradient-bg" />
          )}
          <div>
            <p className="font-semibold text-ink-900 dark:text-ink-50">{row.original.name}</p>
            <p className="text-xs text-ink-400">{row.original.email}</p>
          </div>
        </div>
      ),
    },
    { header: 'Role', accessorKey: 'role', cell: (i: any) => <Badge variant={roleVariant[String(i.getValue())]}>{String(i.getValue())}</Badge> },
    { header: 'Status', accessorKey: 'status', cell: (i: any) => <Badge variant={statusVariant[String(i.getValue())]} dot>{String(i.getValue())}</Badge> },
    { header: 'Last active', accessorKey: 'lastActive', cell: (i: any) => i.getValue() ? formatRelative(String(i.getValue())) : '—' },
    {
      header: 'Actions', id: 'actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => toggleStatus(row.original)} className={cn('rounded-lg p-1.5 transition', row.original.status === 'active' ? 'text-ink-400 hover:text-danger-600 hover:bg-ink-100 dark:hover:bg-ink-800' : 'text-ink-400 hover:text-success-600 hover:bg-ink-100 dark:hover:bg-ink-800')} aria-label="Toggle status">
            {row.original.status === 'active' ? <Ban className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Admin Panel"
        description="Manage users, resources, and monitor system activity."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Admin' }]}
        actions={tab === 'users' && <Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => toast.success('Invite sent')}>Invite user</Button>}
      />

      {/* Overview cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        {[
          { label: 'Users', value: users.length, icon: Users, color: 'primary' },
          { label: 'Datasets', value: datasets.length, icon: Database, color: 'secondary' },
          { label: 'Models', value: models.length, icon: Boxes, color: 'accent' },
          { label: 'Reports', value: reports.length, icon: FileText, color: 'success' },
        ].map((s) => (
          <Card key={s.label} className="flex items-center gap-3 p-4">
            <div className={cn('h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center shrink-0',
              s.color === 'primary' && 'bg-primary-100 text-primary-600 dark:bg-primary-500/20',
              s.color === 'secondary' && 'bg-secondary-100 text-secondary-600 dark:bg-secondary-500/20',
              s.color === 'accent' && 'bg-accent-100 text-accent-600 dark:bg-accent-500/20',
              s.color === 'success' && 'bg-success-100 text-success-600 dark:bg-success-500/20',
            )}>
              <s.icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-ink-400 truncate">{s.label}</p>
              <p className="text-sm sm:text-lg font-bold text-ink-900 dark:text-ink-50">{s.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 glass rounded-2xl p-1.5 overflow-x-auto w-fit max-w-full">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition',
              tab === t.id ? 'bg-primary-600 text-white' : 'text-ink-500 hover:text-ink-900 dark:hover:text-ink-100',
            )}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <Card>
          {loadingUsers ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : usersError ? (
            <div className="p-8 text-center">
              <p className="text-sm text-ink-500 dark:text-ink-400">{usersError}</p>
            </div>
          ) : (
            <DataTable data={users} columns={userColumns} />
          )}
        </Card>
      )}

      {tab === 'datasets' && (
        <Card>
          <DataTable
            data={datasets}
            columns={[
              { header: 'Name', accessorKey: 'name' },
              { header: 'Rows', accessorKey: 'rows', cell: (i: any) => i.getValue() ? Number(i.getValue()).toLocaleString() : '-' },
              { header: 'Owner', accessorKey: 'owner' },
              { header: 'Quality', accessorKey: 'quality', cell: (i: any) => `${i.getValue() || 0}%` },
              { header: 'Status', accessorKey: 'status', cell: (i: any) => <Badge variant="neutral">{String(i.getValue() || '')}</Badge> },
            ]}
          />
        </Card>
      )}

      {tab === 'models' && (
        <Card>
          <DataTable
            data={models}
            columns={[
              { header: 'Name', accessorKey: 'name' },
              { header: 'Algorithm', accessorKey: 'algorithm' },
              { header: 'Version', accessorKey: 'version' },
              { header: 'Accuracy', accessorKey: 'accuracy', cell: (i: any) => `${(Number(i.getValue() || 0) * 100).toFixed(1)}%` },
              { header: 'Status', accessorKey: 'status', cell: (i: any) => <Badge variant={i.getValue() === 'deployed' ? 'success' : 'neutral'} dot>{String(i.getValue() || '')}</Badge> },
            ]}
          />
        </Card>
      )}

      {tab === 'reports' && (
        <Card>
          <DataTable
            data={reports}
            columns={[
              { header: 'Name', accessorKey: 'name' },
              { header: 'Type', accessorKey: 'type' },
              { header: 'Author', accessorKey: 'author' },
              { header: 'Created', accessorKey: 'created' },
            ]}
          />
        </Card>
      )}

      {tab === 'logs' && (
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <ScrollText className="h-5 w-5 text-primary-600" />
            <h3 className="font-bold text-ink-900 dark:text-ink-50">System Logs</h3>
          </div>
          <div className="space-y-2">
            {adminLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 rounded-xl border border-ink-100 dark:border-ink-800 p-3">
                <Badge variant={logVariant[log.level]} className="font-mono text-[10px]">{log.level}</Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink-700 dark:text-ink-200">{log.message}</p>
                  <p className="text-xs text-ink-400 mt-0.5">{log.user} · {formatRelative(log.time)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'analytics' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Predictions by Model" description="Distribution">
            <PieChartCard data={predictionsByModel} />
          </ChartCard>
          <ChartCard title="User Activity" description="Daily active users">
            <BarChartCard
              data={[
                { day: 'Mon', users: 12 }, { day: 'Tue', users: 18 }, { day: 'Wed', users: 22 },
                { day: 'Thu', users: 16 }, { day: 'Fri', users: 24 }, { day: 'Sat', users: 8 }, { day: 'Sun', users: 5 },
              ]}
              xKey="day"
              bars={[{ key: 'users', name: 'Active users', color: '#7c3aed' }]}
            />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
