const path = require('path');
const modelRepository = require('../repositories/modelRepository');
const pythonClient = require('../clients/pythonClient');
const artifactService = require('./artifactService');

async function ensureModelMetadata(userId, model) {
  if (!model) return model;
  const metrics = model.metrics || {};
  if (metrics.metadataAttempted) return model;
  if (!metrics.raw_feature_names || metrics.raw_feature_names.length === 0 || !metrics.feature_columns || metrics.feature_columns.length === 0) {
    try {
      const { path: absoluteModelPath } = await artifactService.getModelArtifact(userId, model._id);
      const meta = await pythonClient.post('/api/v1/prediction/metadata', { modelPath: absoluteModelPath });
      if (meta && (meta.raw_feature_names?.length || meta.feature_names?.length || meta.feature_columns?.length)) {
        const rawNames = meta.raw_feature_names?.length ? meta.raw_feature_names : (meta.feature_names?.length ? meta.feature_names : meta.feature_columns);
        const updatedMetrics = {
          ...metrics,
          raw_feature_names: rawNames,
          feature_names: rawNames,
          feature_columns: meta.feature_columns || rawNames,
          feature_schema: meta.feature_schema || metrics.feature_schema || {},
          task_type: meta.task_type || model.type,
          metadataAttempted: true
        };
        model.metrics = updatedMetrics;
        await modelRepository.update(model._id, { metrics: updatedMetrics });
      } else {
        const updatedMetrics = { ...metrics, metadataAttempted: true };
        model.metrics = updatedMetrics;
        await modelRepository.update(model._id, { metrics: updatedMetrics });
      }
    } catch (e) {
      console.warn(`Could not extract metadata from Python artifact for model ${model._id}:`, e.message);
      const updatedMetrics = { ...metrics, metadataAttempted: true };
      model.metrics = updatedMetrics;
      await modelRepository.update(model._id, { metrics: updatedMetrics }).catch(() => {});
    }
  }
  return model;
}

exports.listModels = async (userId, projectId) => {
  if (projectId && projectId !== 'all') {
    return modelRepository.findByOwnerAndProject(userId, projectId);
  }
  return modelRepository.findByOwner(userId);
};

exports.getModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');
  return ensureModelMetadata(userId, model);
};

exports.deleteModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');
  return modelRepository.delete(modelId);
};

exports.deployModel = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');

  const { path: absoluteModelPath } = await artifactService.getModelArtifact(userId, modelId);
  const result = await pythonClient.post('/api/v1/model/deploy', {
    modelId,
    modelPath: absoluteModelPath
  });

  return modelRepository.update(modelId, {
    status: 'deployed',
    deploymentUrl: result.deploymentUrl
  });
};

exports.getMonitoring = async (userId, modelId) => {
  const model = await modelRepository.findByIdAndOwner(modelId, userId);
  if (!model) throw new Error('Model not found or access denied');

  try {
    const result = await pythonClient.get(`/api/v1/model/${modelId}/monitoring`);
    return {
      ...model.monitoring,
      ...result
    };
  } catch (err) {
    return {
      ...model.monitoring,
      accuracyHistory: [],
      latencyHistory: []
    };
  }
};
