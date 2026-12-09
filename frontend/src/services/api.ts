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

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const config = err.config as
      | (AxiosRequestConfig & { __renderRetryCount?: number })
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

    if (err.response && err.response.status === 401) {
      localStorage.removeItem('myml-user');
      localStorage.removeItem('myml-token');
      localStorage.removeItem('myml-refresh-token');
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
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
