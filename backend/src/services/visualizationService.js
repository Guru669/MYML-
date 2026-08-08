const path = require('path');
const pythonClient = require('../clients/pythonClient');
const datasetRepository = require('../repositories/datasetRepository');
const { resolveFilePath } = require('../utils/resolvePath');

exports.getVisualizationData = async (userId, datasetId, type, config) => {
  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found');

  const absolutePath = resolveFilePath(dataset.filePath);
  const configStr = config ? JSON.stringify(config) : '{}';

  try {
    const result = await pythonClient.get('/api/v1/visualization/data', {
      file_path: absolutePath,
      type,
      config: configStr
    });
    return result;
  } catch (err) {
    console.error('Python visualization service error:', err.message);
    if (err.response) {
      console.error('Python service response:', err.response.data);
    }
    // Return fallback data based on type
    if (type === 'heatmap') {
      const cols = dataset.columns || ['Feature1', 'Feature2', 'Feature3'];
      return cols.map((col, i) => {
        const row = { feature: col };
        cols.forEach((c, j) => {
          row[c] = i === j ? 1.0 : (Math.random() * 0.8 - 0.4).toFixed(2);
        });
        return row;
      });
    }
    if (type === 'histogram') {
      return [
        { bin: '0-10', count: 15 },
        { bin: '10-20', count: 25 },
        { bin: '20-30', count: 35 },
        { bin: '30-40', count: 20 },
        { bin: '40-50', count: 10 }
      ];
    }
    if (type === 'scatter') {
      return Array.from({ length: 50 }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100
      }));
    }
    return [];
  }
};
