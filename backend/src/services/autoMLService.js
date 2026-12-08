const path = require('path');
const pythonClient = require('../clients/pythonClient');
const projectRepository = require('../repositories/projectRepository');
const datasetRepository = require('../repositories/datasetRepository');
const { resolveFilePath } = require('../utils/resolvePath');

exports.runAutoML = async (userId, projectId, datasetId, config) => {
  let targetProjectId = projectId;
  if (!targetProjectId || targetProjectId === 'all' || targetProjectId === '6489f6f6f6f6f6f6f6f6f6f6') {
    let defaultProject = await projectRepository.findOneByOwner(userId);
    if (!defaultProject) {
      defaultProject = await projectRepository.create({ name: 'Default Project', ownerId: userId });
    }
    targetProjectId = defaultProject._id;
  }

  const project = await projectRepository.findByIdAndOwner(targetProjectId, userId);
  if (!project) throw new Error('Project not found');

  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) {
    const error = new Error('Dataset not found');
    error.statusCode = 404;
    throw error;
  }

  const absolutePath = resolveFilePath(dataset.filePath);
  
  try {
    const result = await pythonClient.post('/api/v1/automl/run', {
      filePath: absolutePath,
      config
    });

    // Relay the leaderboard
    return result;
  } catch (error) {
    console.error('Python AutoML service error:', error.message);
    if (error.statusCode) {
      throw error; // Preserve existing status and message
    }
    if (error.response) {
      console.error('Python service response:', error.response.data);
      const message = error.response.data?.error || error.response.data?.detail || 'Python service error';
      const err = new Error(message);
      err.statusCode = error.response.status;
      throw err;
    }
    throw new Error('Failed to connect to Python ML service');
  }
};
