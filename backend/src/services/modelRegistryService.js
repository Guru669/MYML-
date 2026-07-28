const modelRepository = require('../repositories/modelRepository');
const pythonClient = require('../clients/pythonClient');

exports.listModels = async (userId, projectId) => {
  // If projectId is provided, filter by project; otherwise return all models for the user
  if (projectId) {
    return modelRepository.findByOwnerAndProject(userId, projectId);
  }
  return modelRepository.findByOwner(userId);
};

exports.getModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');
  return model;
};

exports.deleteModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');
  return modelRepository.delete(modelId);
};

exports.deployModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');

  // Relay to Python service for deployment logic
  return pythonClient.post('/api/v1/model/deploy', { modelPath: model.filePath });
};
