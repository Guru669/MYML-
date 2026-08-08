export const dashboardStats = [
  { id: 'datasets', label: 'Datasets', value: 7, change: 12.5, trend: 'up', icon: 'Database', color: 'primary' },
  { id: 'models', label: 'Models', value: 6, change: 8.2, trend: 'up', icon: 'Boxes', color: 'secondary' },
  { id: 'predictions', label: 'Predictions', value: 18420, change: 24.1, trend: 'up', icon: 'Lightbulb', color: 'accent' },
  { id: 'accuracy', label: 'Avg. Accuracy', value: '91.4%', change: 2.3, trend: 'up', icon: 'Target', color: 'success' },
];

export const accuracyTrend = [
  { epoch: 1, train: 0.62, val: 0.58 },
  { epoch: 5, train: 0.74, val: 0.71 },
  { epoch: 10, train: 0.83, val: 0.79 },
  { epoch: 15, train: 0.88, val: 0.84 },
  { epoch: 20, train: 0.91, val: 0.87 },
  { epoch: 25, train: 0.93, val: 0.89 },
  { epoch: 30, train: 0.94, val: 0.91 },
  { epoch: 35, train: 0.95, val: 0.91 },
  { epoch: 40, train: 0.96, val: 0.92 },
];

export const predictionsByModel = [
  { name: 'XGBoost', value: 8200, color: '#059669' },
  { name: 'Neural Net', value: 5400, color: '#0d9488' },
  { name: 'Random Forest', value: 3100, color: '#f59e0b' },
  { name: 'Logistic', value: 1720, color: '#14b8a6' },
];

export const recentActivity = [
  { id: 1, user: 'Aisha R.', action: 'deployed model', target: 'Churn XGBoost v3', time: '2025-06-15T10:24:00Z', type: 'deploy' },
  { id: 2, user: 'David C.', action: 'trained model', target: 'Housing GBM', time: '2025-06-15T09:12:00Z', type: 'train' },
  { id: 3, user: 'Sofia M.', action: 'uploaded dataset', target: 'Credit Risk', time: '2025-06-15T08:40:00Z', type: 'upload' },
  { id: 4, user: 'Aisha R.', action: 'generated report', target: 'Q2 Model Audit', time: '2025-06-14T17:55:00Z', type: 'report' },
  { id: 5, user: 'David C.', action: 'ran prediction batch', target: '12,400 rows', time: '2025-06-14T16:20:00Z', type: 'predict' },
  { id: 6, user: 'Sofia M.', action: 'archived model', target: 'Iris RF', time: '2025-06-14T14:02:00Z', type: 'archive' },
];

export const quickActions = [
  { label: 'Upload Dataset', icon: 'Upload', path: '/app/datasets', color: 'primary' },
  { label: 'Train Model', icon: 'BrainCircuit', path: '/app/training', color: 'secondary' },
  { label: 'Run Prediction', icon: 'Lightbulb', path: '/app/prediction', color: 'accent' },
  { label: 'View Reports', icon: 'FileText', path: '/app/reports', color: 'success' },
];
