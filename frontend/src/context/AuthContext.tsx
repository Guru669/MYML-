import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api';
import { socketService } from '../services/socket';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Engineer' | 'Viewer';
  avatar: string | null;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USER: User = {
  id: 'usr-001',
  name: 'Aisha Rahman',
  email: 'aisha@northwind.io',
  role: 'Admin',
  avatar: 'https://images.pexels.com/photos/3756679/pexels-photo-3756679.jpeg?auto=compress&cs=tinysrgb&w=200',
};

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
      id: backendUser.userId || backendUser.id,
      name: backendUser.name,
      email: backendUser.email,
      role: 'Admin', // Default to Admin for UI dashboard privileges
      avatar: DEMO_USER.avatar,
    });
  };

  const register = async (name: string, email: string, password: string) => {
    await api.post('/auth/signup', { name, email, password });
    // Automatically log in after registration
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('myml-token');
    localStorage.removeItem('myml-refresh-token');
    persist(null);
  };

  const updateUser = (patch: Partial<User>) =>
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));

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
