import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Mail, Camera, Shield, Bell, Globe, Save, Loader2, Building } from 'lucide-react';
import { PageHeader, Input, Button, Card, Badge } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [organization, setOrganization] = useState(user?.organization || 'MyML Studio');
  const [bio, setBio] = useState(user?.bio || 'Machine Learning Engineer & Data Enthusiast');
  const [saving, setSaving] = useState(false);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setOrganization(user.organization || 'MyML Studio');
      setBio(user.bio || 'Machine Learning Engineer & Data Enthusiast');
    }
  }, [user]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be less than 2MB');
      return;
    }
    setAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const onSave = async () => {
    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('organization', organization);
      formData.append('bio', bio);
      if (avatar) formData.append('avatar', avatar);

      const { data: updatedUser } = await api.put('/users/profile', formData);
      await updateUser({
        name: updatedUser.name,
        email: updatedUser.email,
        organization: updatedUser.organization,
        bio: updatedUser.bio,
        avatar: updatedUser.avatar || null,
      }, false);
      toast.success('Profile updated successfully');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5001';
  const displayAvatar = avatarPreview || (user?.avatar?.startsWith('http') ? user.avatar : user?.avatar ? `${apiBase}${user.avatar}` : null);

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Manage your personal information and preferences."
        breadcrumbs={[{ label: 'Settings', path: '/app/settings' }, { label: 'Profile' }]}
        actions={
          <Button
            leftIcon={saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            onClick={onSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              {displayAvatar ? (
                <img src={displayAvatar} alt={user?.name} className="h-24 w-24 rounded-2xl object-cover border-4 border-white dark:border-ink-800 shadow-xl" />
              ) : (
                <div className="h-24 w-24 rounded-2xl gradient-bg flex items-center justify-center text-white text-2xl font-bold">
                  {name ? name[0]?.toUpperCase() : 'U'}
                </div>
              )}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-2 -right-2 rounded-xl bg-primary-600 p-2 text-white shadow-glow hover:bg-primary-700 transition"
                aria-label="Change photo"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-4 font-bold text-lg text-ink-900 dark:text-ink-50">{name}</h3>
            <p className="text-sm text-ink-500 dark:text-ink-400">{email}</p>
            <Badge variant="primary" className="mt-2">{user?.role || 'Viewer'}</Badge>
          </div>
          <div className="mt-6 space-y-3 text-sm">
            <div className="flex items-center gap-2 text-ink-500"><Shield className="h-4 w-4" /> Role: {user?.role || 'Viewer'}</div>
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
            <Button
              leftIcon={saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              onClick={onSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
