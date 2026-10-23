import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Palette, Bell, Shield, Sliders, Save, Moon, Sun, Monitor, Key, Smartphone, Check } from 'lucide-react';
import { PageHeader, Card, Button, Input, Select, ThemeSwitcher, Badge } from '../../components/ui';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils';

const sections = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'theme', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'preferences', label: 'Preferences', icon: Sliders },
];

export default function SettingsPage() {
  const { theme, setTheme, accentColor, setAccentColor, fontSize, setFontSize } = useTheme();
  const { user, updateUser } = useAuth();
  const [active, setActive] = useState('profile');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [organization, setOrganization] = useState(user?.organization || 'MyML Studio');
  const [role, setRole] = useState<string>(user?.role || 'Admin');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [notif, setNotif] = useState({ email: true, push: true, training: true, reports: false, mentions: true });
  const [prefs, setPrefs] = useState({ language: 'en', timezone: 'UTC', autoSave: true, beta: false });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setOrganization(user.organization || 'MyML Studio');
      setRole(user.role || 'Admin');
      setBio(user.bio || '');
    }
  }, [user]);

  const save = async () => {
    try {
      setSaving(true);
      await updateUser({
        name,
        email,
        organization,
        role: role as any,
        bio,
      });
      toast.success('Settings saved successfully');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your account, appearance, and platform preferences."
        breadcrumbs={[{ label: 'Dashboard', path: '/app/dashboard' }, { label: 'Settings' }]}
        actions={<Button leftIcon={<Save className="h-4 w-4" />} onClick={save}>Save changes</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar nav */}
        <Card className="lg:col-span-1 h-fit">
          <nav className="space-y-1">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={cn(
                  'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active === s.id ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-300' : 'text-ink-500 dark:text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800',
                )}
              >
                <s.icon className="h-4 w-4" /> {s.label}
              </button>
            ))}
          </nav>
        </Card>

        {/* Content */}
        <div className="lg:col-span-3">
          {active === 'profile' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-ink-900 dark:text-ink-50">Profile Settings</h3>
                <Button size="sm" leftIcon={<Save className="h-4 w-4" />} onClick={save} loading={saving}>Save profile</Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
                <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input label="Organization" value={organization} onChange={(e) => setOrganization(e.target.value)} />
                <Select
                  label="Role"
                  value={role.toLowerCase()}
                  onChange={(e) => setRole(e.target.value)}
                  options={[{ value: 'admin', label: 'Admin' }, { value: 'engineer', label: 'Engineer' }, { value: 'viewer', label: 'Viewer' }]}
                />
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-ink-700 dark:text-ink-300 mb-1.5">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-ink-200 dark:border-ink-700 bg-white/70 dark:bg-ink-900/60 px-4 py-2.5 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none"
                  placeholder="Tell us about yourself..."
                />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <Link to="/app/profile" className="text-sm text-primary-600 hover:underline">View full profile →</Link>
                <Button leftIcon={<Save className="h-4 w-4" />} onClick={save} loading={saving}>Save changes</Button>
              </div>
            </Card>
          )}

          {active === 'theme' && (
            <Card>
              <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Appearance</h3>
              <p className="text-sm text-ink-500 dark:text-ink-400 mb-4">Choose how MyML Studio looks to you.</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ].map((m) => {
                  const isSelected = theme === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setTheme(m.id as any);
                        toast.success(`Theme set to ${m.label}`);
                      }}
                      className={cn(
                        'rounded-2xl border-2 p-5 text-center transition',
                        isSelected ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-ink-200 dark:border-ink-700 hover:border-ink-300',
                      )}
                    >
                      <m.icon className={cn('h-6 w-6 mx-auto mb-2', isSelected ? 'text-primary-600' : 'text-ink-400')} />
                      <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{m.label}</p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex items-center justify-between rounded-xl bg-ink-50 dark:bg-ink-800/60 p-4">
                <div>
                  <p className="text-sm font-medium text-ink-900 dark:text-ink-50">Quick toggle</p>
                  <p className="text-xs text-ink-400">Switch between light and dark instantly</p>
                </div>
                <ThemeSwitcher />
              </div>

              {/* Theme customizer */}
              <div className="mt-6">
                <h4 className="font-semibold text-ink-900 dark:text-ink-50 mb-3">Accent Color</h4>
                <p className="text-sm text-ink-500 dark:text-ink-400 mb-3">Customize the primary accent color used across the app.</p>
                <div className="flex flex-wrap gap-3">
                  {[
                    { name: 'Emerald', value: '#059669' },
                    { name: 'Blue', value: '#2563eb' },
                    { name: 'Teal', value: '#0d9488' },
                    { name: 'Cyan', value: '#06b6d4' },
                    { name: 'Green', value: '#16a34a' },
                    { name: 'Orange', value: '#ea580c' },
                    { name: 'Rose', value: '#e11d48' },
                    { name: 'Amber', value: '#d97706' },
                  ].map((c) => {
                    const isSelected = accentColor === c.name;
                    return (
                      <button
                        key={c.value}
                        onClick={() => {
                          setAccentColor(c.name as any);
                          toast.success(`Accent color changed to ${c.name}`);
                        }}
                        className={cn(
                          'group relative h-12 w-12 rounded-2xl transition hover:scale-110 flex items-center justify-center',
                          isSelected && 'ring-4 ring-offset-2 ring-primary-500 dark:ring-offset-ink-900'
                        )}
                        style={{ backgroundColor: c.value }}
                        aria-label={c.name}
                      >
                        <Check className={cn('h-5 w-5 text-white transition-opacity', isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6">
                <h4 className="font-semibold text-ink-900 dark:text-ink-50 mb-3">Font Size</h4>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'Compact', label: 'Compact' },
                    { id: 'Default', label: 'Default' },
                    { id: 'Large', label: 'Large' },
                  ].map((f) => {
                    const isSelected = fontSize === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => {
                          setFontSize(f.id as any);
                          toast.success(`Font size set to ${f.label}`);
                        }}
                        className={cn(
                          'rounded-xl border-2 p-3 text-center transition',
                          isSelected ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-ink-200 dark:border-ink-700 hover:border-ink-300',
                        )}
                      >
                        <p className={cn('font-medium text-ink-900 dark:text-ink-50', f.id === 'Compact' && 'text-xs', f.id === 'Default' && 'text-sm', f.id === 'Large' && 'text-base')}>
                          {f.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

          {active === 'notifications' && (
            <Card>
              <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Notifications</h3>
              <div className="space-y-1">
                {[
                  { key: 'email', label: 'Email notifications', desc: 'Receive emails about activity in your workspace.' },
                  { key: 'push', label: 'Push notifications', desc: 'Get real-time push alerts in your browser.' },
                  { key: 'training', label: 'Training alerts', desc: 'Notify when a training job completes or fails.' },
                  { key: 'reports', label: 'Report ready', desc: 'Notify when a generated report is available.' },
                  { key: 'mentions', label: 'Mentions', desc: 'Notify when a teammate mentions you.' },
                ].map((n) => (
                  <label key={n.key} className="flex items-center justify-between rounded-xl p-3 hover:bg-ink-50 dark:hover:bg-ink-800/60 cursor-pointer transition">
                    <div>
                      <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{n.label}</p>
                      <p className="text-xs text-ink-400">{n.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={(notif as any)[n.key]}
                      onChange={(e) => setNotif((p) => ({ ...p, [n.key]: e.target.checked }))}
                      className="h-5 w-9 rounded-full appearance-none bg-ink-200 dark:bg-ink-700 checked:bg-primary-600 relative cursor-pointer transition after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:bg-white after:rounded-full after:transition checked:after:translate-x-4"
                    />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {active === 'security' && (
            <div className="space-y-6">
              <Card>
                <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Change Password</h3>
                <div className="space-y-4">
                  <Input label="Current password" type="password" placeholder="••••••••" leftIcon={<Key className="h-4 w-4" />} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="New password" type="password" placeholder="••••••••" leftIcon={<Key className="h-4 w-4" />} />
                    <Input label="Confirm new password" type="password" placeholder="••••••••" leftIcon={<Key className="h-4 w-4" />} />
                  </div>
                  <Button onClick={() => toast.success('Password updated')}>Update password</Button>
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-success-100 dark:bg-success-500/20 flex items-center justify-center text-success-600">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink-900 dark:text-ink-50">Two-factor authentication</p>
                      <p className="text-sm text-ink-400">Enabled · via authenticator app</p>
                    </div>
                  </div>
                  <Badge variant="success" dot>Active</Badge>
                </div>
              </Card>
              <Card>
                <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Active Sessions</h3>
                <div className="space-y-2">
                  {[
                    { device: 'MacBook Pro · Chrome', loc: 'San Francisco, US', current: true },
                    { device: 'iPhone 15 · Safari', loc: 'San Francisco, US', current: false },
                  ].map((s) => (
                    <div key={s.device} className="flex items-center justify-between rounded-xl border border-ink-100 dark:border-ink-800 p-3">
                      <div className="flex items-center gap-3">
                        <Smartphone className="h-5 w-5 text-ink-400" />
                        <div>
                          <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{s.device}</p>
                          <p className="text-xs text-ink-400">{s.loc}</p>
                        </div>
                      </div>
                      {s.current ? <Badge variant="success">This device</Badge> : <Button size="sm" variant="ghost" onClick={() => toast('Session revoked')}>Revoke</Button>}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {active === 'preferences' && (
            <Card>
              <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Preferences</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label="Language" options={[{ value: 'en', label: 'English' }, { value: 'es', label: 'Español' }, { value: 'fr', label: 'Français' }, { value: 'de', label: 'Deutsch' }]} defaultValue={prefs.language} />
                <Select label="Timezone" options={[{ value: 'UTC', label: 'UTC' }, { value: 'PST', label: 'PST (UTC-8)' }, { value: 'EST', label: 'EST (UTC-5)' }, { value: 'CET', label: 'CET (UTC+1)' }]} defaultValue={prefs.timezone} />
              </div>
              <div className="mt-4 space-y-3">
                <label className="flex items-center justify-between rounded-xl p-3 hover:bg-ink-50 dark:hover:bg-ink-800/60 cursor-pointer">
                  <div><p className="text-sm font-medium text-ink-900 dark:text-ink-50">Auto-save drafts</p><p className="text-xs text-ink-400">Save training configs automatically</p></div>
                  <input type="checkbox" checked={prefs.autoSave} onChange={(e) => setPrefs((p) => ({ ...p, autoSave: e.target.checked }))} className="h-5 w-9 rounded-full appearance-none bg-ink-200 dark:bg-ink-700 checked:bg-primary-600 relative cursor-pointer after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:bg-white after:rounded-full after:transition checked:after:translate-x-4" />
                </label>
                <label className="flex items-center justify-between rounded-xl p-3 hover:bg-ink-50 dark:hover:bg-ink-800/60 cursor-pointer">
                  <div><p className="text-sm font-medium text-ink-900 dark:text-ink-50">Beta features</p><p className="text-xs text-ink-400">Try new features before release</p></div>
                  <input type="checkbox" checked={prefs.beta} onChange={(e) => setPrefs((p) => ({ ...p, beta: e.target.checked }))} className="h-5 w-9 rounded-full appearance-none bg-ink-200 dark:bg-ink-700 checked:bg-primary-600 relative cursor-pointer after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:bg-white after:rounded-full after:transition checked:after:translate-x-4" />
                </label>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
