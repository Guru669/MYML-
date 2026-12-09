const trainingRepository = require('../repositories/trainingRepository');
const modelRepository = require('../repositories/modelRepository');
const projectRepository = require('../repositories/projectRepository');
const pythonClient = require('../clients/pythonClient');
const { getIO } = require('../config/socket');
const backgroundJobService = require('./backgroundJobService');
const artifactService = require('./artifactService');

exports.getAlgorithms = async () => {
  return await pythonClient.get('/api/v1/training/algorithms');
};

exports.compareAlgorithms = async (userId, datasetId, algorithms, targetColumn, testSize) => {
  const { path: absolutePath } = await artifactService.getDatasetArtifact(userId, datasetId);
  return await pythonClient.post('/api/v1/training/compare', {
    file_path: absolutePath,
    algorithms,
    target_column: targetColumn,
    test_size: testSize
  });
};

exports.analyzeDataset = async (userId, datasetId, targetColumn) => {
  const { path: absolutePath } = await artifactService.getDatasetArtifact(userId, datasetId);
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

  const { dataset } = await artifactService.getDatasetArtifact(userId, datasetId);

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

  let job;
  try {
    job = await backgroundJobService.createJob({
      ownerId: userId,
      projectId: targetProjectId,
      type: 'training',
      payload: { trainingRunId: trainingRun._id.toString() }
    });
  } catch (error) {
    await trainingRepository.update(trainingRun._id, {
      status: 'failed',
      error: 'Could not queue training job'
    });
    throw error;
  }

  return trainingRepository.update(trainingRun._id, { jobId: job._id });
};

exports.processTrainingJob = async (payload) => {
  const trainingRun = await trainingRepository.findById(payload.trainingRunId);
  if (!trainingRun) throw new Error('Training run not found');
  const { config, ownerId, projectId } = trainingRun;
  try {
    const { path: absolutePath } = await artifactService.getDatasetArtifact(ownerId, trainingRun.datasetId);
    const project = await projectRepository.findByIdAndOwner(projectId, ownerId);
    if (!project) throw new Error('Training resources are no longer available');

    const result = await pythonClient.post('/api/v1/training/train', {
      file_path: absolutePath,
      algorithm: config.algorithm,
      target_column: config.targetColumn,
      parameters: config.parameters,
      test_size: config.testSize,
      model_name: config.modelName || `Model_${trainingRun._id}`,
      userId: ownerId.toString(),
      trainingRunId: trainingRun._id.toString()
    });

    const model = await modelRepository.create({
      projectId,
      ownerId,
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
      io.to(ownerId.toString()).emit('training_completed', {
        trainingRunId: trainingRun._id,
        modelId: model._id
      });
    }

    return { trainingRunId: trainingRun._id.toString(), modelId: model._id.toString() };
  } catch (error) {
    const errorMessage = error.response?.data?.error || error.message;
    await trainingRepository.update(trainingRun._id, {
      status: 'failed',
      error: errorMessage
    });
    const io = getIO();
    if (io) {
      io.to(ownerId.toString()).emit('training_failed', {
        trainingRunId: trainingRun._id,
        error: errorMessage
      });
    }
    throw error;
  }
};

exports.recordTrainingProgress = async ({ userId, trainingRunId, step, status, detail }) => {
  const run = await trainingRepository.findByIdAndOwner(trainingRunId, userId);
  if (!run) return null;
  return backgroundJobService.updateTrainingProgress({
    userId,
    trainingRunId,
    step,
    status,
    detail
  });
};

exports.markTrainingCancelled = async (ownerId, jobId) => {
  const run = await trainingRepository.findByJobAndOwner(jobId, ownerId);
  if (!run) return null;
  return trainingRepository.update(run._id, { status: 'cancelled' });
};

exports.markTrainingFailed = async (trainingRunId, errorMessage) => {
  const run = await trainingRepository.findById(trainingRunId);
  if (!run || run.status !== 'training') return null;

  const failedRun = await trainingRepository.update(run._id, {
    status: 'failed',
    error: errorMessage
  });
  const io = getIO();
  if (io) {
    io.to(run.ownerId.toString()).emit('training_failed', {
      trainingRunId: run._id,
      error: errorMessage
    });
  }
  return failedRun;
};

exports.getTrainingRun = async (userId, runId) => {
  return trainingRepository.findByIdAndOwner(runId, userId);
};

exports.listTrainingRuns = async (userId, projectId) => {
  return trainingRepository.findByProject(projectId, userId);
};
