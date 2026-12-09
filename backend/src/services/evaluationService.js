const evaluationRepository = require('../repositories/evaluationRepository');
const modelRepository = require('../repositories/modelRepository');
const pythonClient = require('../clients/pythonClient');
const artifactService = require('./artifactService');

exports.evaluateModel = async (userId, projectId, modelId, datasetId) => {
  const [{ path: absoluteModelPath }, { path: absoluteDatasetPath }] = await Promise.all([
    artifactService.getModelArtifact(userId, modelId),
    artifactService.getDatasetArtifact(userId, datasetId)
  ]);

  const result = await pythonClient.post('/api/v1/evaluation/run', {
    modelPath: absoluteModelPath,
    datasetPath: absoluteDatasetPath
  });

  return evaluationRepository.create({
    projectId,
    ownerId: userId,
    modelId,
    datasetId,
    metrics: result.metrics,
    plots: result.plots
  });
};

exports.getByModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found');
  return evaluationRepository.findByModel(modelId);
};
