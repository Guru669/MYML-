import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api';
import { socketService } from '../services/socket';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Engineer' | 'Viewer';
  avatar: string | null;
  organization?: string;
  bio?: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (patch: Partial<User>, syncToBackend?: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('myml-user');
      return stored ? JSON.parse(stored) : null;
    } catch (err) {
      console.error('Failed to parse stored user', err);
      return null;
    }
  });

  const persist = (u: User | null) => {
    setUser(u);
    if (u) localStorage.setItem('myml-user', JSON.stringify(u));
    else localStorage.removeItem('myml-user');
  };

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, refreshToken, user: backendUser } = res.data;
    localStorage.setItem('myml-token', token);
    localStorage.setItem('myml-refresh-token', refreshToken);
    persist({
      id: backendUser.userId || backendUser.id || backendUser._id,
      name: backendUser.name,
      email: backendUser.email,
      role: backendUser.role || 'Admin',
      avatar: backendUser.avatar || null,
      organization: backendUser.organization || 'MyML Studio',
      bio: backendUser.bio || 'Machine Learning Engineer & Data Enthusiast',
    });
  };

  const register = async (name: string, email: string, password: string) => {
    await api.post('/auth/signup', { name, email, password });
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('myml-token');
    localStorage.removeItem('myml-refresh-token');
    persist(null);
  };

  const updateUser = async (patch: Partial<User>, syncToBackend = true) => {
    setUser((prev) => {
      const next = prev ? { ...prev, ...patch } : null;
      if (next) localStorage.setItem('myml-user', JSON.stringify(next));
      return next;
    });
    if (!syncToBackend) return;
    try {
      await api.put('/users/profile', patch);
    } catch (err) {
      console.warn('Could not sync user profile to backend:', err);
    }
  };

  // Sync profile from backend on startup if token is available
  useEffect(() => {
    const token = localStorage.getItem('myml-token');
    if (token) {
      api.get('/users/me').then((res) => {
        if (res.data) {
          persist({
            id: res.data.userId || res.data.id,
            name: res.data.name,
            email: res.data.email,
            role: res.data.role || 'Admin',
            avatar: res.data.avatar || null,
            organization: res.data.organization || 'MyML Studio',
            bio: res.data.bio || 'Machine Learning Engineer & Data Enthusiast',
          });
        }
      }).catch((_err) => {
        // Token might be expired or not yet valid
      });
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      socketService.connect(user.id);
    } else {
      socketService.disconnect();
    }
  }, [user?.id]);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, login, register, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
