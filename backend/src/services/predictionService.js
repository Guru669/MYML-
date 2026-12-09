const predictionRepository = require('../repositories/predictionRepository');
const pythonClient = require('../clients/pythonClient');
const artifactService = require('./artifactService');

exports.predict = async (userId, projectId, modelId, inputData) => {
  const { model, path: absoluteModelPath } = await artifactService.getModelArtifact(userId, modelId);
  const result = await pythonClient.post('/api/v1/prediction/single', {
    modelPath: absoluteModelPath,
    data: inputData
  });

  const targetProjectId = (projectId && projectId !== 'all') ? projectId : model.projectId;

  const record = await predictionRepository.create({
    projectId: targetProjectId,
    ownerId: userId,
    modelId,
    inputData,
    outputData: result.prediction,
    confidence: result.confidence,
    probabilities: result.probabilities,
    latencyMs: result.latency_ms,
    modelVersion: model.version || 1,
    type: 'single'
  });

  return {
    _id: record._id,
    outputData: result.prediction,
    confidence: result.confidence,
    probabilities: result.probabilities,
    latencyMs: result.latency_ms,
    modelId: model._id,
    modelVersion: model.version || 1,
    algorithm: model.algorithm,
    taskType: result.task_type || model.type
  };
};

exports.predictBatch = async (userId, projectId, modelId, datasetId) => {
  const [{ model, path: absoluteModelPath }, { path: absoluteBatchPath }] = await Promise.all([
    artifactService.getModelArtifact(userId, modelId),
    artifactService.getDatasetArtifact(userId, datasetId)
  ]);
  const result = await pythonClient.post('/api/v1/prediction/batch', {
    modelPath: absoluteModelPath,
    filePath: absoluteBatchPath
  });

  const targetProjectId = (projectId && projectId !== 'all') ? projectId : model.projectId;

  const record = await predictionRepository.create({
    projectId: targetProjectId,
    ownerId: userId,
    modelId,
    inputData: { datasetId },
    outputData: { predictions: result.predictions, probabilities: result.probabilities, count: result.count },
    latencyMs: result.latency_ms,
    modelVersion: model.version || 1,
    type: 'batch'
  });

  return {
    _id: record._id,
    outputData: {
      predictions: result.predictions,
      probabilities: result.probabilities,
      count: result.count
    },
    latencyMs: result.latency_ms,
    modelId: model._id,
    modelVersion: model.version || 1
  };
};

exports.getHistory = async (userId) => {
  return predictionRepository.findByOwner(userId);
};
