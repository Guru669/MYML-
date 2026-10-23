const path = require('path');
const predictionRepository = require('../repositories/predictionRepository');
const modelRepository = require('../repositories/modelRepository');
const pythonClient = require('../clients/pythonClient');

exports.predict = async (userId, projectId, modelId, inputData) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found');

  const absoluteModelPath = path.resolve(model.filePath);
  const result = await pythonClient.post('/api/v1/prediction/single', {
    modelPath: absoluteModelPath,
    data: inputData
  });

  return predictionRepository.create({
    projectId,
    ownerId: userId,
    modelId,
    inputData,
    outputData: result.prediction,
    type: 'single'
  });
};

exports.predictBatch = async (userId, projectId, modelId, filePath) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found');

  const absoluteModelPath = path.resolve(model.filePath);
  const absoluteBatchPath = path.resolve(filePath);
  const result = await pythonClient.post('/api/v1/prediction/batch', {
    modelPath: absoluteModelPath,
    filePath: absoluteBatchPath
  });

  return predictionRepository.create({
    projectId,
    ownerId: userId,
    modelId,
    inputData: { filePath },
    outputData: { predictions: result.predictions },
    type: 'batch'
  });
};

exports.getHistory = async (userId) => {
  return predictionRepository.findByOwner(userId);
};
