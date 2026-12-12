import axios, { type AxiosRequestConfig } from 'axios';
import { sleep } from '../utils';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000, // Increased to 60s for standard requests
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('myml-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type RetryConfig = AxiosRequestConfig & { __authRetry?: boolean };

let refreshPromise: Promise<string | null> | null = null;

function tryRefreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = localStorage.getItem('myml-refresh-token');
      if (!refreshToken) return null;
      try {
        // Use a bare axios call so a 401 here can't recurse through this interceptor
        const res = await axios.post(`${api.defaults.baseURL}/auth/refresh-token`, { refreshToken });
        const newToken = res.data?.token;
        if (!newToken) return null;
        localStorage.setItem('myml-token', newToken);
        return newToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

function forceLogout() {
  localStorage.removeItem('myml-user');
  localStorage.removeItem('myml-token');
  localStorage.removeItem('myml-refresh-token');
  if (typeof window !== 'undefined' && !window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
    window.location.href = '/login';
  }
}

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const config = err.config as
      | (AxiosRequestConfig & { __renderRetryCount?: number; __authRetry?: boolean })
      | undefined;
    const status = err.response?.status;
    const retryableMethod = config?.method
      ? ['get', 'post', 'put', 'patch'].includes(config.method.toLowerCase())
      : false;

    if (status === 503 && retryableMethod) {
      const retryCount = config?.__renderRetryCount || 0;
      if (retryCount < 3) {
        config!.__renderRetryCount = retryCount + 1;
        await sleep(5000 * (retryCount + 1));
        return api.request(config);
      }
    }

    if (status === 401 && config && !config.__authRetry) {
      const isAuthCall = typeof config.url === 'string' && config.url.includes('/auth/');
      if (!isAuthCall) {
        const newToken = await tryRefreshToken();
        if (newToken) {
          config.__authRetry = true;
          if (config.headers && typeof (config.headers as any).set === 'function') {
            (config.headers as any).set('Authorization', `Bearer ${newToken}`);
          } else {
            config.headers = { ...(config.headers || {}), Authorization: `Bearer ${newToken}` };
          }
          return api.request(config as RetryConfig);
        }
      }
      forceLogout();
    }
    return Promise.reject(err);
  },
);

export default api;

// Mock-friendly wrappers. When real endpoints exist, swap the bodies for `api.get/post`.
export async function fetchJSON<T>(data: T, delay = 400): Promise<T> {
  await sleep(delay);
  return data;
}
