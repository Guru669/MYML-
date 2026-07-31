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
  const result = await pythonClient.post('/api/v1/model/deploy', {
    modelId,
    modelPath: model.filePath
  });

  return modelRepository.update(modelId, {
    status: 'deployed',
    deploymentUrl: result.deploymentUrl
  });
};

exports.getMonitoring = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');

  // In a real app, this would aggregate data from a monitoring DB or logs
  // For now, we return the data stored on the model object, potentially updated by Python
  const result = await pythonClient.get(`/api/v1/model/${modelId}/monitoring`);

  // Merge or return
  return {
    ...model.monitoring,
    ...result,
    accuracyHistory: result.accuracyHistory || [0.94, 0.95, 0.94, 0.96, 0.95], // mock history
    latencyHistory: result.latencyHistory || [45, 48, 42, 50, 44]
  };
};
