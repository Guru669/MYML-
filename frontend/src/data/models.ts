export const models = [
  { id: 'mdl-001', name: 'Churn XGBoost v3', algorithm: 'XGBoost', version: '3.1.0', status: 'deployed', accuracy: 0.942, trainTime: 184, created: '2025-06-14', dataset: 'Customer Churn', f1: 0.928, precision: 0.935, recall: 0.921 },
  { id: 'mdl-002', name: 'Housing GBM', algorithm: 'Gradient Boosting', version: '1.2.0', status: 'trained', accuracy: 0.891, trainTime: 312, created: '2025-06-13', dataset: 'Housing Prices', f1: 0.884, precision: 0.879, recall: 0.889 },
  { id: 'mdl-003', name: 'Credit Logistic', algorithm: 'Logistic Regression', version: '2.0.1', status: 'trained', accuracy: 0.812, trainTime: 42, created: '2025-06-11', dataset: 'Credit Risk', f1: 0.806, precision: 0.814, recall: 0.798 },
  { id: 'mdl-004', name: 'MNIST CNN', algorithm: 'Neural Network', version: '5.0.0', status: 'deployed', accuracy: 0.991, trainTime: 4120, created: '2025-06-09', dataset: 'MNIST Images', f1: 0.990, precision: 0.991, recall: 0.989 },
  { id: 'mdl-005', name: 'Iris RF', algorithm: 'Random Forest', version: '1.0.0', status: 'archived', accuracy: 0.967, trainTime: 8, created: '2025-06-06', dataset: 'Iris', f1: 0.965, precision: 0.967, recall: 0.963 },
  { id: 'mdl-006', name: 'Wine SVM', algorithm: 'Support Vector Machine', version: '1.4.2', status: 'trained', accuracy: 0.874, trainTime: 96, created: '2025-06-03', dataset: 'Wine Quality', f1: 0.868, precision: 0.871, recall: 0.865 },
];

export const leaderboard = [
  { rank: 1, name: 'Churn XGBoost v3', algorithm: 'XGBoost', accuracy: 0.942, f1: 0.928, trainTime: 184, status: 'best' },
  { rank: 2, name: 'Churn LightGBM', algorithm: 'LightGBM', accuracy: 0.938, f1: 0.924, trainTime: 142, status: 'candidate' },
  { rank: 3, name: 'Churn RF', algorithm: 'Random Forest', accuracy: 0.921, f1: 0.912, trainTime: 210, status: 'candidate' },
  { rank: 4, name: 'Churn GBM', algorithm: 'Gradient Boosting', accuracy: 0.918, f1: 0.908, trainTime: 268, status: 'candidate' },
  { rank: 5, name: 'Churn Logistic', algorithm: 'Logistic Regression', accuracy: 0.812, f1: 0.806, trainTime: 42, status: 'candidate' },
  { rank: 6, name: 'Churn SVM', algorithm: 'Support Vector Machine', accuracy: 0.836, f1: 0.829, trainTime: 156, status: 'candidate' },
];

export const algorithms = [
  { id: 'xgboost', name: 'XGBoost', category: 'Ensemble', description: 'Gradient-boosted trees with high accuracy.', icon: 'Trees' },
  { id: 'lightgbm', name: 'LightGBM', category: 'Ensemble', description: 'Fast gradient boosting on histograms.', icon: 'Trees' },
  { id: 'random_forest', name: 'Random Forest', category: 'Ensemble', description: 'Bagged decision trees with voting.', icon: 'Trees' },
  { id: 'gradient_boosting', name: 'Gradient Boosting', category: 'Ensemble', description: 'Sequential boosting of weak learners.', icon: 'TrendingUp' },
  { id: 'logistic', name: 'Logistic Regression', category: 'Linear', description: 'Linear model for classification.', icon: 'LineChart' },
  { id: 'linear', name: 'Linear Regression', category: 'Linear', description: 'Linear model for regression tasks.', icon: 'LineChart' },
  { id: 'svm', name: 'Support Vector Machine', category: 'Kernel', description: 'Margin-maximizing classifier.', icon: 'Circle' },
  { id: 'knn', name: 'K-Nearest Neighbors', category: 'Instance', description: 'Instance-based lazy learner.', icon: 'Network' },
  { id: 'neural_net', name: 'Neural Network', category: 'Deep', description: 'Multi-layer perceptron classifier.', icon: 'BrainCircuit' },
  { id: 'kmeans', name: 'K-Means', category: 'Clustering', description: 'Unsupervised centroid clustering.', icon: 'CircleDot' },
];

export const hyperparameters = {
  xgboost: [
    { key: 'n_estimators', label: 'Estimators', type: 'number', default: 100, min: 10, max: 1000, step: 10 },
    { key: 'max_depth', label: 'Max Depth', type: 'number', default: 6, min: 1, max: 20, step: 1 },
    { key: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.1, min: 0.001, max: 1, step: 0.01 },
    { key: 'subsample', label: 'Subsample', type: 'number', default: 0.8, min: 0.1, max: 1, step: 0.05 },
    { key: 'objective', label: 'Objective', type: 'select', default: 'binary:logistic', options: ['binary:logistic', 'multi:softmax', 'reg:squarederror'] },
  ],
  random_forest: [
    { key: 'n_estimators', label: 'Estimators', type: 'number', default: 100, min: 10, max: 1000, step: 10 },
    { key: 'max_depth', label: 'Max Depth', type: 'number', default: 10, min: 1, max: 50, step: 1 },
    { key: 'min_samples_split', label: 'Min Samples Split', type: 'number', default: 2, min: 2, max: 20, step: 1 },
    { key: 'criterion', label: 'Criterion', type: 'select', default: 'gini', options: ['gini', 'entropy'] },
  ],
  logistic: [
    { key: 'C', label: 'Regularization (C)', type: 'number', default: 1.0, min: 0.01, max: 100, step: 0.1 },
    { key: 'max_iter', label: 'Max Iterations', type: 'number', default: 100, min: 10, max: 1000, step: 10 },
    { key: 'penalty', label: 'Penalty', type: 'select', default: 'l2', options: ['l1', 'l2', 'elasticnet'] },
  ],
  neural_net: [
    { key: 'hidden_layer_sizes', label: 'Hidden Layers', type: 'text', default: '128,64,32' },
    { key: 'learning_rate_init', label: 'Learning Rate', type: 'number', default: 0.001, min: 0.0001, max: 0.1, step: 0.0001 },
    { key: 'batch_size', label: 'Batch Size', type: 'number', default: 32, min: 8, max: 512, step: 8 },
    { key: 'epochs', label: 'Epochs', type: 'number', default: 50, min: 1, max: 500, step: 1 },
    { key: 'activation', label: 'Activation', type: 'select', default: 'relu', options: ['relu', 'tanh', 'sigmoid'] },
  ],
};
