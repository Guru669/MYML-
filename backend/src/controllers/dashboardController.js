const fs = require('fs');
const path = require('path');
const datasetRepository = require('../repositories/datasetRepository');
const modelRepository = require('../repositories/modelRepository');
const reportRepository = require('../repositories/reportRepository');
const activityRepository = require('../repositories/activityRepository');
const predictionRepository = require('../repositories/predictionRepository');
const trainingRepository = require('../repositories/trainingRepository');

function getStorageUsed() {
  try {
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadsDir)) return 0;

    const files = fs.readdirSync(uploadsDir);
    let totalSize = 0;
    for (const file of files) {
      const stats = fs.statSync(path.join(uploadsDir, file));
      totalSize += stats.size;
    }
    return totalSize / (1024 * 1024 * 1024); // GB
  } catch (e) {
    return 0;
  }
}

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Fetch data with individual error handling
    let datasets = [];
    let models = [];
    let activities = [];
    let reports = [];
    let predictions = [];
    let trainingRuns = [];

    try { datasets = (await datasetRepository.findByOwner(userId)) || []; } catch (e) { console.error('DS Err:', e.message); }
    try { models = (await modelRepository.findByOwner(userId)) || []; } catch (e) { console.error('Model Err:', e.message); }
    try { activities = (await activityRepository.findByOwner(userId)) || []; } catch (e) { console.error('Act Err:', e.message); }
    try { if (reportRepository.findByOwner) reports = (await reportRepository.findByOwner(userId)) || []; } catch (e) { console.error('Rep Err:', e.message); }
    try { if (predictionRepository.findByOwner) predictions = (await predictionRepository.findByOwner(userId)) || []; } catch (e) { console.error('Pred Err:', e.message); }
    try { if (trainingRepository.findByOwner) trainingRuns = (await trainingRepository.findByOwner(userId)) || []; } catch (e) { console.error('Train Err:', e.message); }

    // Normalize to arrays
    datasets = Array.isArray(datasets) ? datasets : [];
    models = Array.isArray(models) ? models : [];
    activities = Array.isArray(activities) ? activities : [];
    reports = Array.isArray(reports) ? reports : [];
    predictions = Array.isArray(predictions) ? predictions : [];
    trainingRuns = Array.isArray(trainingRuns) ? trainingRuns : [];

    const deployedCount = models.filter(m => m && m.status === 'deployed').length;

    const validDatasets = datasets.filter(d => d && typeof d.qualityScore === 'number');
    const avgQuality = validDatasets.length > 0
      ? Math.round(validDatasets.reduce((acc, d) => acc + (d.qualityScore || 0), 0) / validDatasets.length)
      : 0;

    const validModels = models.filter(m => m && m.metrics && typeof m.metrics.accuracy === 'number');
    const avgAccuracy = validModels.length > 0
      ? (validModels.reduce((acc, m) => acc + m.metrics.accuracy, 0) / validModels.length)
      : 0;

    const stats = [
      { id: 'datasets', label: 'Datasets', value: datasets.length, change: 0, trend: 'up', icon: 'Database', color: 'primary' },
      { id: 'models', label: 'Models', value: models.length, change: 0, trend: 'up', icon: 'Boxes', color: 'secondary' },
      { id: 'predictions', label: 'Predictions', value: predictions.length, change: 0, trend: 'up', icon: 'Lightbulb', color: 'accent' },
      { id: 'accuracy', label: 'Avg. Accuracy', value: (avgAccuracy * 100).toFixed(1) + '%', change: 0, trend: 'up', icon: 'Target', color: 'success' },
    ];

    const accuracyTrend = models
      .filter(model => model && Number.isFinite(model.metrics?.accuracy))
      .slice(0, 10)
      .reverse()
      .map((model, index) => ({
        model: model.name || `Model ${index + 1}`,
        accuracy: model.metrics.accuracy * 100
      }));
    const latestTrainingRun = trainingRuns[0]
      ? {
          status: trainingRuns[0].status,
          accuracy: Number.isFinite(trainingRuns[0].metrics?.accuracy)
            ? trainingRuns[0].metrics.accuracy
            : null
        }
      : null;

    const predictionsByModel = [];
    const modelCounts = {};
    predictions.forEach(p => {
      if (p) {
        const name = p.modelName || 'Unknown Model';
        modelCounts[name] = (modelCounts[name] || 0) + 1;
      }
    });
    Object.entries(modelCounts).forEach(([name, count]) => {
      predictionsByModel.push({ name, value: count });
    });

    res.status(200).json({
      stats,
      recentActivity: activities.slice(0, 6),
      recentDatasets: datasets.slice(0, 3),
      recentModels: models.slice(0, 3),
      recentReports: reports.slice(0, 3),
      avgQuality,
      deployedCount,
      accuracyTrend,
      predictionsByModel,
      storageUsed: getStorageUsed(),
      runningJobs: trainingRuns.filter(r => r && r.status === 'training').length,
      latestTrainingRun
    });
  } catch (err) {
    console.error('CRITICAL DASHBOARD ERROR:', err);
    next(err);
  }
};
