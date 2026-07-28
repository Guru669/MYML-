const evaluationRepository = require('../repositories/evaluationRepository');
const modelRepository = require('../repositories/modelRepository');
const datasetRepository = require('../repositories/datasetRepository');
const pythonClient = require('../clients/pythonClient');

exports.evaluateModel = async (userId, projectId, modelId, datasetId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found');

  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found');

  const result = await pythonClient.post('/api/v1/evaluation/run', {
    modelPath: model.filePath,
    datasetPath: dataset.filePath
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
