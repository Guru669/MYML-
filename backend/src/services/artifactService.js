const datasetRepository = require('../repositories/datasetRepository');
const modelRepository = require('../repositories/modelRepository');
const { resolveFilePath } = require('../utils/resolvePath');

function getArtifactPath(resource, label) {
  if (!resource.filePath) {
    const error = new Error(`${label} artifact is not available`);
    error.statusCode = 404;
    throw error;
  }
  return resolveFilePath(resource.filePath);
}

exports.getDatasetArtifact = async (ownerId, datasetId) => {
  const dataset = await datasetRepository.findByIdAndOwner(datasetId, ownerId);
  if (!dataset) {
    const error = new Error('Dataset not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return { dataset, path: getArtifactPath(dataset, 'Dataset') };
};

exports.getModelArtifact = async (ownerId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, ownerId);
  if (!model) {
    const error = new Error('Model not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return { model, path: getArtifactPath(model, 'Model') };
};
