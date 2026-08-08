export const datasets = [
  { id: 'ds-001', name: 'Customer Churn', rows: 7043, cols: 21, size: 1843200, type: 'CSV', status: 'ready', quality: 96, created: '2025-06-12', owner: 'Aisha R.', missing: 0.4, duplicates: 0.1, target: 'churn' },
  { id: 'ds-002', name: 'Housing Prices', rows: 14650, cols: 18, size: 4298750, type: 'CSV', status: 'ready', quality: 92, created: '2025-06-10', owner: 'David C.', missing: 1.2, duplicates: 0.0, target: 'price' },
  { id: 'ds-003', name: 'Credit Risk', rows: 32581, cols: 12, size: 7864300, type: 'Parquet', status: 'processing', quality: 88, created: '2025-06-08', owner: 'Sofia M.', missing: 2.1, duplicates: 0.3, target: 'default' },
  { id: 'ds-004', name: 'MNIST Images', rows: 70000, cols: 784, size: 52400000, type: 'NPZ', status: 'ready', quality: 99, created: '2025-06-05', owner: 'Aisha R.', missing: 0.0, duplicates: 0.0, target: 'label' },
  { id: 'ds-005', name: 'Iris', rows: 150, cols: 5, size: 4600, type: 'CSV', status: 'ready', quality: 100, created: '2025-06-01', owner: 'David C.', missing: 0.0, duplicates: 0.0, target: 'species' },
  { id: 'ds-006', name: 'Wine Quality', rows: 1599, cols: 12, size: 95000, type: 'CSV', status: 'ready', quality: 94, created: '2025-05-28', owner: 'Sofia M.', missing: 0.0, duplicates: 0.2, target: 'quality' },
  { id: 'ds-007', name: 'Titanic', rows: 891, cols: 12, size: 60000, type: 'CSV', status: 'archived', quality: 79, created: '2025-05-20', owner: 'Aisha R.', missing: 8.1, duplicates: 0.0, target: 'survived' },
];

export const datasetPreview = [
  { age: 42, tenure: 24, monthlyCharges: 88.4, contract: 'Two year', churn: 'No' },
  { age: 35, tenure: 12, monthlyCharges: 56.9, contract: 'One year', churn: 'No' },
  { age: 58, tenure: 48, monthlyCharges: 102.3, contract: 'Two year', churn: 'No' },
  { age: 29, tenure: 3, monthlyCharges: 29.85, contract: 'Month-to-month', churn: 'Yes' },
  { age: 47, tenure: 18, monthlyCharges: 73.6, contract: 'One year', churn: 'No' },
  { age: 31, tenure: 1, monthlyCharges: 49.95, contract: 'Month-to-month', churn: 'Yes' },
  { age: 64, tenure: 60, monthlyCharges: 115.2, contract: 'Two year', churn: 'No' },
  { age: 38, tenure: 9, monthlyCharges: 64.1, contract: 'Month-to-month', churn: 'Yes' },
];

export const datasetStats = {
  numeric: 14,
  categorical: 6,
  datetime: 1,
  text: 0,
  missingTotal: 284,
  duplicates: 7,
  outliers: 142,
  memory: '1.8 MB',
};
