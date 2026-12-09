const path = require('path');
const pythonClient = require('../clients/pythonClient');
const artifactService = require('./artifactService');

exports.getVisualizationData = async (userId, datasetId, type, config) => {
  const { path: absolutePath } = await artifactService.getDatasetArtifact(userId, datasetId);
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
      const message = err.response.data?.error || err.response.data?.detail || 'Visualization service failed';
      const error = new Error(message);
      error.statusCode = err.response.status;
      throw error;
    }
    throw new Error('Failed to compute visualization data: ' + err.message);
  }
};
