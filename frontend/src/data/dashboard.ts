export const dashboardStats = [
  { id: 'datasets', label: 'Datasets', value: 0, change: 0, trend: 'up', icon: 'Database', color: 'primary' },
  { id: 'models', label: 'Models', value: 0, change: 0, trend: 'up', icon: 'Boxes', color: 'secondary' },
  { id: 'predictions', label: 'Predictions', value: 0, change: 0, trend: 'up', icon: 'Lightbulb', color: 'accent' },
  { id: 'accuracy', label: 'Avg. Accuracy', value: '0.0%', change: 0, trend: 'up', icon: 'Target', color: 'success' },
];

export const accuracyTrend = [];

export const predictionsByModel = [];

export const recentActivity = [];

export const quickActions = [
  { label: 'Upload Dataset', icon: 'Upload', path: '/app/datasets', color: 'primary' },
  { label: 'Train Model', icon: 'BrainCircuit', path: '/app/training', color: 'secondary' },
  { label: 'Run Prediction', icon: 'Lightbulb', path: '/app/prediction', color: 'accent' },
  { label: 'View Reports', icon: 'FileText', path: '/app/reports', color: 'success' },
];
