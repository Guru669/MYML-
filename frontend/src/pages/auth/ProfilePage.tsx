import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Camera, Shield, Bell, Globe, Save, Building } from 'lucide-react';
import { PageHeader, Input, Button, Card, Badge } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [organization, setOrganization] = useState(user?.organization || 'MyML Studio');
  const [bio, setBio] = useState(user?.bio || 'Machine Learning Engineer & Data Enthusiast');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setOrganization(user.organization || 'MyML Studio');
      setBio(user.bio || 'Machine Learning Engineer & Data Enthusiast');
    }
  }, [user]);

  const onSave = async () => {
    try {
      setSaving(true);
      await updateUser({ name, email, organization, bio });
      toast.success('Profile updated successfully');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Manage your personal information and preferences."
        breadcrumbs={[{ label: 'Settings', path: '/app/settings' }, { label: 'Profile' }]}
        actions={<Button leftIcon={<Save className="h-4 w-4" />} onClick={onSave} loading={saving}>Save changes</Button>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="h-24 w-24 rounded-2xl object-cover" />
              ) : (
                <div className="h-24 w-24 rounded-2xl gradient-bg flex items-center justify-center text-white text-2xl font-bold">
                  {name ? name[0]?.toUpperCase() : 'U'}
                </div>
              )}
              <button className="absolute -bottom-2 -right-2 rounded-xl bg-primary-600 p-2 text-white shadow-glow hover:bg-primary-700 transition" aria-label="Change photo">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-4 font-bold text-lg text-ink-900 dark:text-ink-50">{name}</h3>
            <p className="text-sm text-ink-500 dark:text-ink-400">{email}</p>
            <Badge variant="primary" className="mt-2">{user?.role || 'Admin'}</Badge>
          </div>
          <div className="mt-6 space-y-3 text-sm">
            <div className="flex items-center gap-2 text-ink-500"><Shield className="h-4 w-4" /> Role: {user?.role || 'Admin'}</div>
            <div className="flex items-center gap-2 text-ink-500"><Globe className="h-4 w-4" /> Organization: {organization}</div>
            <div className="flex items-center gap-2 text-ink-500"><Bell className="h-4 w-4" /> Email notifications on</div>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h3 className="font-bold text-ink-900 dark:text-ink-50 mb-4">Personal information</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" leftIcon={<User className="h-4 w-4" />} value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email" leftIcon={<Mail className="h-4 w-4" />} value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Organization" leftIcon={<Building className="h-4 w-4" />} value={organization} onChange={(e) => setOrganization(e.target.value)} />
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
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => navigate('/app/settings')}>Cancel</Button>
            <Button leftIcon={<Save className="h-4 w-4" />} onClick={onSave} loading={saving}>Save changes</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
