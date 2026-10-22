export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Engineer' | 'Viewer';
  status: 'active' | 'invited' | 'suspended';
  avatar?: string;
  lastActive?: string;
}

export interface AdminLog {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  user: string;
  time: string;
}

export interface ReportItem {
  id?: string;
  name: string;
  type: string;
  author: string;
  created: string;
}

export const confusionMatrix: any[] = [];
export const rocCurve: any[] = [];
export const featureImportance: any[] = [];
export const evaluationMetrics = {
  accuracy: 0.92,
  precision: 0.89,
  recall: 0.91,
  f1: 0.90,
  auc: 0.95,
  logLoss: 0.18,
};
export const predictionHistory: any[] = [];
export const correlationMatrix: any[] = [];
export const histogramData: any[] = [];
export const scatterData: any[] = [];

export const reports: ReportItem[] = [
  { name: 'Churn Analysis Q1', type: 'PDF', author: 'Alex Chen', created: '2026-03-15' },
  { name: 'Model Drift Audit', type: 'Executive Summary', author: 'Sara Connor', created: '2026-03-20' },
  { name: 'Hyperparameter Tuning Log', type: 'Technical', author: 'Dev Team', created: '2026-04-01' },
];

export const users: User[] = [
  { id: '1', name: 'Admin User', email: 'admin@myml.ai', role: 'Admin', status: 'active', lastActive: new Date().toISOString() },
  { id: '2', name: 'Alex Chen', email: 'alex@myml.ai', role: 'Engineer', status: 'active', lastActive: new Date().toISOString() },
  { id: '3', name: 'Sara Connor', email: 'sara@myml.ai', role: 'Viewer', status: 'invited', lastActive: undefined },
];

export const adminLogs: AdminLog[] = [
  { id: '1', level: 'INFO', message: 'User admin@myml.ai logged in successfully', user: 'admin@myml.ai', time: new Date().toISOString() },
  { id: '2', level: 'INFO', message: 'Model churn_rf_v2 deployed to production', user: 'alex@myml.ai', time: new Date().toISOString() },
  { id: '3', level: 'WARN', message: 'High CPU utilization detected on worker 3', user: 'system', time: new Date().toISOString() },
];

export const notifications: any[] = [];
