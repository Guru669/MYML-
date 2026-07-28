export const confusionMatrix = [
  { actual: 'No', predictedNo: 920, predictedYes: 80 },
  { actual: 'Yes', predictedNo: 110, predictedYes: 890 },
];

export const rocCurve = [
  { fpr: 0, tpr: 0 },
  { fpr: 0.02, tpr: 0.32 },
  { fpr: 0.05, tpr: 0.58 },
  { fpr: 0.1, tpr: 0.78 },
  { fpr: 0.18, tpr: 0.88 },
  { fpr: 0.28, tpr: 0.93 },
  { fpr: 0.42, tpr: 0.97 },
  { fpr: 0.6, tpr: 0.99 },
  { fpr: 1, tpr: 1 },
];

export const featureImportance = [
  { feature: 'tenure', importance: 0.28 },
  { feature: 'monthlyCharges', importance: 0.21 },
  { feature: 'contract', importance: 0.18 },
  { feature: 'totalCharges', importance: 0.12 },
  { feature: 'age', importance: 0.08 },
  { feature: 'paymentMethod', importance: 0.06 },
  { feature: 'internetService', importance: 0.04 },
  { feature: 'paperlessBilling', importance: 0.03 },
];

export const evaluationMetrics = {
  accuracy: 0.942,
  precision: 0.935,
  recall: 0.921,
  f1: 0.928,
  auc: 0.961,
  logLoss: 0.184,
};

export const predictionHistory = [
  { id: 'prd-001', input: 'tenure=24, charges=88.4', output: 'No churn', confidence: 0.92, model: 'Churn XGBoost v3', time: '2025-06-15T11:02:00Z' },
  { id: 'prd-002', input: 'tenure=3, charges=29.85', output: 'Churn', confidence: 0.87, model: 'Churn XGBoost v3', time: '2025-06-15T10:58:00Z' },
  { id: 'prd-003', input: 'tenure=48, charges=102.3', output: 'No churn', confidence: 0.95, model: 'Churn XGBoost v3', time: '2025-06-15T10:40:00Z' },
  { id: 'prd-004', input: 'tenure=1, charges=49.95', output: 'Churn', confidence: 0.81, model: 'Churn XGBoost v3', time: '2025-06-15T10:12:00Z' },
  { id: 'prd-005', input: 'tenure=18, charges=73.6', output: 'No churn', confidence: 0.89, model: 'Churn XGBoost v3', time: '2025-06-15T09:50:00Z' },
];

export const correlationMatrix = [
  { feature: 'age', age: 1.0, tenure: 0.42, charges: 0.31, churn: 0.18 },
  { feature: 'tenure', age: 0.42, tenure: 1.0, charges: 0.55, churn: -0.35 },
  { feature: 'charges', age: 0.31, tenure: 0.55, charges: 1.0, churn: 0.19 },
  { feature: 'churn', age: 0.18, tenure: -0.35, charges: 0.19, churn: 1.0 },
];

export const histogramData = [
  { bin: '0-10', count: 420 },
  { bin: '10-20', count: 680 },
  { bin: '20-30', count: 1240 },
  { bin: '30-40', count: 1820 },
  { bin: '40-50', count: 1560 },
  { bin: '50-60', count: 980 },
  { bin: '60-70', count: 540 },
  { bin: '70-80', count: 280 },
  { bin: '80-90', count: 120 },
  { bin: '90-100', count: 40 },
];

export const scatterData = Array.from({ length: 40 }, (_, i) => ({
  x: Math.round(Math.random() * 100),
  y: Math.round(Math.random() * 100),
  group: i % 2 === 0 ? 'A' : 'B',
}));

export const reports = [
  { id: 'rpt-001', name: 'Q2 Model Audit', type: 'PDF', size: '2.4 MB', created: '2025-06-14', author: 'Aisha R.', status: 'ready' },
  { id: 'rpt-002', name: 'Churn Model Evaluation', type: 'PDF', size: '1.8 MB', created: '2025-06-13', author: 'David C.', status: 'ready' },
  { id: 'rpt-003', name: 'Data Quality Report', type: 'PDF', size: '920 KB', created: '2025-06-12', author: 'Sofia M.', status: 'ready' },
  { id: 'rpt-004', name: 'AutoML Summary', type: 'PDF', size: '3.1 MB', created: '2025-06-10', author: 'Aisha R.', status: 'ready' },
  { id: 'rpt-005', name: 'Prediction Batch 0042', type: 'CSV', size: '640 KB', created: '2025-06-09', author: 'David C.', status: 'ready' },
];

export const users = [
  { id: 'usr-001', name: 'Aisha Rahman', email: 'aisha@northwind.io', role: 'Admin', status: 'active', lastActive: '2025-06-15T10:24:00Z', avatar: 'https://images.pexels.com/photos/3756679/pexels-photo-3756679.jpeg?auto=compress&cs=tinysrgb&w=200' },
  { id: 'usr-002', name: 'David Chen', email: 'david@quantix.com', role: 'Engineer', status: 'active', lastActive: '2025-06-15T09:12:00Z', avatar: 'https://images.pexels.com/photos/220817/pexels-photo-220817.jpeg?auto=compress&cs=tinysrgb&w=200' },
  { id: 'usr-003', name: 'Sofia Martinez', email: 'sofia@lumenhealth.com', role: 'Engineer', status: 'active', lastActive: '2025-06-15T08:40:00Z', avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=200' },
  { id: 'usr-004', name: 'Liam O\'Brien', email: 'liam@northwind.io', role: 'Viewer', status: 'invited', lastActive: null, avatar: null },
  { id: 'usr-005', name: 'Priya Nair', email: 'priya@quantix.com', role: 'Engineer', status: 'suspended', lastActive: '2025-06-01T14:00:00Z', avatar: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=200' },
];

export const adminLogs = [
  { id: 'log-001', level: 'INFO', message: 'Model mdl-001 deployed to production', user: 'Aisha R.', time: '2025-06-15T10:24:00Z' },
  { id: 'log-002', level: 'WARN', message: 'Dataset ds-003 has 2.1% missing values', user: 'Sofia M.', time: '2025-06-15T08:40:00Z' },
  { id: 'log-003', level: 'ERROR', message: 'Training job job-8821 failed: OOM', user: 'David C.', time: '2025-06-14T22:15:00Z' },
  { id: 'log-004', level: 'INFO', message: 'User usr-004 invited to workspace', user: 'Aisha R.', time: '2025-06-14T16:00:00Z' },
  { id: 'log-005', level: 'INFO', message: 'Report rpt-001 generated', user: 'Aisha R.', time: '2025-06-14T17:55:00Z' },
];

export const notifications = [
  { id: 'n1', title: 'Model deployed', message: 'Churn XGBoost v3 is now live.', time: '10m ago', read: false, type: 'success' },
  { id: 'n2', title: 'Training complete', message: 'Housing GBM reached 89.1% accuracy.', time: '2h ago', read: false, type: 'info' },
  { id: 'n3', title: 'Data quality warning', message: 'Credit Risk dataset has 2.1% missing values.', time: '5h ago', read: true, type: 'warning' },
  { id: 'n4', title: 'Storage 80% full', message: 'Consider archiving old datasets.', time: '1d ago', read: true, type: 'warning' },
];
