const path = require('path');
const trainingRepository = require('../repositories/trainingRepository');
const modelRepository = require('../repositories/modelRepository');
const projectRepository = require('../repositories/projectRepository');
const datasetRepository = require('../repositories/datasetRepository');
const pythonClient = require('../clients/pythonClient');
const { getIO } = require('../config/socket');
const { resolveFilePath } = require('../utils/resolvePath');

exports.getAlgorithms = async () => {
  return await pythonClient.get('/api/v1/training/algorithms');
};

exports.compareAlgorithms = async (userId, filePath, algorithms, targetColumn, testSize) => {
  const absolutePath = resolveFilePath(filePath);
  return await pythonClient.post('/api/v1/training/compare', {
    file_path: absolutePath,
    algorithms,
    target_column: targetColumn,
    test_size: testSize
  });
};

exports.analyzeDataset = async (userId, datasetId, targetColumn) => {
  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) {
    const error = new Error('Dataset not found or access denied');
    error.statusCode = 404;
    throw error;
  }

  const absolutePath = resolveFilePath(dataset.filePath);
  return await pythonClient.post('/api/v1/training/analyze', {
    file_path: absolutePath,
    target_column: targetColumn
  });
};

exports.startTraining = async (userId, projectId, datasetId, config) => {
  let targetProjectId = projectId;

  if (!targetProjectId || targetProjectId === 'all' || targetProjectId === '6489f6f6f6f6f6f6f6f6f6f6') {
    let defaultProject = await projectRepository.findOneByOwner(userId);
    if (!defaultProject) {
      defaultProject = await projectRepository.create({ name: 'Default Project', ownerId: userId });
    }
    targetProjectId = defaultProject._id;
  }

  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found or access denied');

  if (!targetProjectId) targetProjectId = dataset.projectId;

  const project = await projectRepository.findByIdAndOwner(targetProjectId, userId);
  if (!project) throw new Error('Project not found or access denied');

  const trainingRun = await trainingRepository.create({
    projectId: targetProjectId,
    ownerId: userId,
    datasetId,
    config,
    status: 'training',
    progress: 0
  });

  (async () => {
    try {
      const absolutePath = resolveFilePath(dataset.filePath);
      const result = await pythonClient.post('/api/v1/training/train', {
        file_path: absolutePath,
        algorithm: config.algorithm,
        target_column: config.targetColumn,
        parameters: config.parameters,
        test_size: config.testSize,
        model_name: config.modelName || `Model_${trainingRun._id}`,
        userId: userId.toString(),
        trainingRunId: trainingRun._id.toString()
      });

      const model = await modelRepository.create({
        projectId: targetProjectId,
        ownerId: userId,
        name: config.modelName || `Model_${trainingRun._id}`,
        algorithm: config.algorithm,
        type: result.task_type,
        filePath: result.modelPath,
        metrics: result.metrics,
        trainingRunId: trainingRun._id
      });

      await trainingRepository.update(trainingRun._id, {
        status: 'completed',
        modelId: model._id,
        metrics: result.metrics,
        progress: 100
      });

      const io = getIO();
      if (io) {
        io.to(userId.toString()).emit('training_completed', { trainingRunId: trainingRun._id, modelId: model._id });
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message;
      console.error('Training background error:', errorMessage);
      await trainingRepository.update(trainingRun._id, { status: 'failed', error: errorMessage });
      const io = getIO();
      if (io) {
        io.to(userId.toString()).emit('training_failed', { trainingRunId: trainingRun._id, error: errorMessage });
      }
    }
  })();

  return trainingRun;
};

exports.getTrainingRun = async (userId, runId) => {
  return trainingRepository.findByIdAndOwner(runId, userId);
};

exports.listTrainingRuns = async (userId, projectId) => {
  return trainingRepository.findByProject(projectId);
};
