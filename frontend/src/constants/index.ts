export const APP_NAME = 'MyML Studio';
export const APP_TAGLINE = 'Enterprise Machine Learning Platform';

export const COLORS = {
  primary: '#059669',
  secondary: '#0D9488',
  accent: '#F59E0B',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  dark: '#0F172A',
  light: '#F8FAFC',
};

export const CHART_COLORS = [
  '#059669', '#0d9488', '#f59e0b', '#22c55e', '#14b8a6',
  '#ef4444', '#ec4899', '#0ea5e9', '#f97316', '#84cc16',
];

export const NAV_ITEMS: { label: string; path: string; icon: string; adminOnly?: boolean }[] = [
  { label: 'Dashboard', path: '/app/dashboard', icon: 'LayoutDashboard' },
  { label: 'Datasets', path: '/app/datasets', icon: 'Database' },
  { label: 'Preprocessing', path: '/app/preprocessing', icon: 'Wand2' },
  { label: 'Training', path: '/app/training', icon: 'BrainCircuit' },
  { label: 'Python Lab', path: '/app/python-lab', icon: 'Terminal' },
  { label: 'Evaluation & Audit', path: '/app/evaluation', icon: 'Target' },
  { label: 'AutoML', path: '/app/automl', icon: 'Sparkles' },
  { label: 'Synthetic Data', path: '/app/synthetic-data', icon: 'FlaskConical' },
  { label: 'Stress Testing', path: '/app/stress-testing', icon: 'Activity' },
  { label: 'Fairness & Bias', path: '/app/fairness', icon: 'Scale' },
  { label: 'Research Scientist', path: '/app/research', icon: 'BookOpenCheck' },
  { label: 'ML Knowledge Graph', path: '/app/knowledge-graph', icon: 'Network' },
  { label: 'ML Digital Twin', path: '/app/digital-twin', icon: 'Orbit' },
  { label: 'Model Marketplace', path: '/app/marketplace', icon: 'Store' },
  { label: 'Prediction', path: '/app/prediction', icon: 'Lightbulb' },
  { label: 'Visualization', path: '/app/visualization', icon: 'BarChart3' },
  { label: 'Reports', path: '/app/reports', icon: 'FileText' },
  { label: 'Models', path: '/app/models', icon: 'Boxes' },
  { label: 'Recommendations', path: '/app/recommendations', icon: 'Lightbulb' },
  { label: 'Admin', path: '/app/admin', icon: 'ShieldCheck', adminOnly: true },
  { label: 'Settings', path: '/app/settings', icon: 'Settings' },
];

export const PRICING_PLANS = [
  {
    name: 'Starter',
    price: 0,
    period: 'forever',
    description: 'For individuals exploring ML workflows.',
    features: ['1 project', '5 datasets', 'Community support', 'Basic algorithms', '1 GB storage'],
    cta: 'Start free',
    highlight: false,
  },
  {
    name: 'Pro',
    price: 49,
    period: 'per month',
    description: 'For teams building production ML.',
    features: ['Unlimited projects', '100 datasets', 'Priority support', 'All algorithms', 'AutoML', '100 GB storage', 'API access'],
    cta: 'Start 14-day trial',
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: null,
    period: 'custom',
    description: 'For organizations at scale.',
    features: ['SSO & SAML', 'Dedicated support', 'On-prem deployment', 'Audit logs', 'Unlimited storage', 'SLA 99.99%'],
    cta: 'Contact sales',
    highlight: false,
  },
];

export const FAQS = [
  { q: 'Do I need ML experience to use MyML Studio?', a: 'No. Our guided workflows and AutoML capabilities let you build models without writing code, while advanced users retain full control over hyperparameters and pipelines.' },
  { q: 'Which algorithms are supported?', a: 'We support regression, classification, clustering, tree-based ensembles, gradient boosting, neural networks, and more — all configurable through a visual interface.' },
  { q: 'Can I export my trained models?', a: 'Yes. Every trained model can be downloaded in standard formats, deployed to a managed endpoint, or exported with full metadata for reproducibility.' },
  { q: 'Is my data secure?', a: 'All data is encrypted in transit and at rest. Enterprise plans add SSO, audit logs, and on-premise deployment options for full compliance.' },
  { q: 'Do you offer a free plan?', a: 'Yes, the Starter plan is free forever and includes everything you need to explore the platform and build your first models.' },
];

export const TESTIMONIALS = [
  { name: 'Aisha Rahman', role: 'Head of Data, Northwind', quote: 'MyML Studio cut our model deployment time from weeks to hours. The AutoML leaderboard alone paid for itself in the first month.', avatar: 'https://images.pexels.com/photos/3756679/pexels-photo-3756679.jpeg?auto=compress&cs=tinysrgb&w=200' },
  { name: 'David Chen', role: 'ML Engineer, Quantix', quote: 'The preprocessing and evaluation modules are best-in-class. Our team finally has one source of truth for every experiment.', avatar: 'https://images.pexels.com/photos/220817/pexels-photo-220817.jpeg?auto=compress&cs=tinysrgb&w=200' },
  { name: 'Sofia Martinez', role: 'CTO, Lumen Health', quote: 'We replaced three tools with MyML Studio. The visualizations and reports make model governance effortless.', avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=200' },
];

export const STATS = [
  { label: 'Models trained', value: '2.4M+' },
  { label: 'Active teams', value: '8,500+' },
  { label: 'Uptime SLA', value: '99.99%' },
  { label: 'Avg. deploy time', value: '< 5 min' },
];
