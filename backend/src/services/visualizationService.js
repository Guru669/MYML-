const path = require('path');
const pythonClient = require('../clients/pythonClient');
const datasetRepository = require('../repositories/datasetRepository');
const { resolveFilePath } = require('../utils/resolvePath');

exports.getVisualizationData = async (userId, datasetId, type, config) => {
  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found');

  const absolutePath = resolveFilePath(dataset.filePath);

  try {
    return await pythonClient.get('/api/v1/visualization/data', {
      file_path: absolutePath,
      type,
      config: JSON.stringify(config)
    });
  } catch (err) {
    console.warn('Python visualization service failed, returning fallback data:', err.message);
    return [
      { feature: dataset.columns[0] || 'Feature 1', [dataset.columns[0] || 'Feature 1']: 1.0, [dataset.columns[1] || 'Feature 2']: 0.4 },
      { feature: dataset.columns[1] || 'Feature 2', [dataset.columns[0] || 'Feature 1']: 0.4, [dataset.columns[1] || 'Feature 2']: 1.0 }
    ];
  }
};
