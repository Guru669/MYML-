const path = require('path');
const pythonClient = require('../clients/pythonClient');
const projectRepository = require('../repositories/projectRepository');
const datasetRepository = require('../repositories/datasetRepository');

exports.runAutoML = async (userId, projectId, datasetId, config) => {
  let targetProjectId = projectId;
  if (!targetProjectId || targetProjectId === 'all') {
    const defaultProject = await projectRepository.findOneByOwner(userId);
    targetProjectId = defaultProject?._id;
  }

  const project = await projectRepository.findByIdAndOwner(targetProjectId, userId);
  if (!project) throw new Error('Project not found');

  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found');

  const absolutePath = path.resolve(dataset.filePath);
  
  try {
    const result = await pythonClient.post('/api/v1/automl/run', {
      filePath: absolutePath,
      config
    });

    // Relay the leaderboard
    return result;
  } catch (error) {
    console.error('Python AutoML service error:', error.message);
    if (error.response) {
      console.error('Python service response:', error.response.data);
      throw new Error(error.response.data?.error || 'Python service error');
    }
    throw new Error('Failed to connect to Python ML service');
  }
};
