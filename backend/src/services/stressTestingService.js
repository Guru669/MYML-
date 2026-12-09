const mongoose = require('mongoose');
const StressTest = require('../models/StressTest');
const projectRepository = require('../repositories/projectRepository');
const artifactService = require('./artifactService');
const pythonClient = require('../clients/pythonClient');

const MAX_SCENARIOS = 6;
const MAX_REPEATS = 3;
const MAX_SEED = 4294967295;
const SCENARIO_KINDS = new Set(['gaussian_noise', 'feature_shuffle']);

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function validateConfiguration(targetColumn, scenarios, seed, repeats) {
  if (typeof targetColumn !== 'string' || !targetColumn.trim() || targetColumn.length > 128) {
    throw invalidInput('A target column of at most 128 characters is required');
  }
  if (!Array.isArray(scenarios) || scenarios.length < 1 || scenarios.length > MAX_SCENARIOS) {
    throw invalidInput(`Provide between 1 and ${MAX_SCENARIOS} stress scenarios`);
  }
  for (const scenario of scenarios) {
    if (!scenario || !SCENARIO_KINDS.has(scenario.kind)) {
      throw invalidInput('Unsupported stress scenario');
    }
    if (typeof scenario.severity !== 'number' || !Number.isFinite(scenario.severity) ||
        scenario.severity < 0.01 || scenario.severity > 0.5) {
      throw invalidInput('Scenario severity must be between 0.01 and 0.5');
    }
    if (scenario.kind === 'feature_shuffle' &&
        (typeof scenario.column !== 'string' || !scenario.column.trim() || scenario.column.length > 128)) {
      throw invalidInput('Feature shuffle requires a column name');
    }
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    throw invalidInput(`seed must be an integer between 0 and ${MAX_SEED}`);
  }
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > MAX_REPEATS) {
    throw invalidInput(`repeats must be between 1 and ${MAX_REPEATS}`);
  }
}

exports.run = async (userId, modelId, datasetId, targetColumn, scenarios, seed = 42, repeats = 1) => {
  validateConfiguration(targetColumn, scenarios, seed, repeats);
  const [{ model, path: modelPath }, { dataset, path: datasetPath }] = await Promise.all([
    artifactService.getModelArtifact(userId, modelId),
    artifactService.getDatasetArtifact(userId, datasetId)
  ]);
  const project = await projectRepository.findByIdAndOwner(dataset.projectId, userId);
  if (!project) {
    const error = new Error('Dataset project not found or access denied');
    error.statusCode = 404;
    throw error;
  }

  const result = await pythonClient.post('/api/v1/stress-testing/run', {
    modelPath,
    datasetPath,
    targetColumn: targetColumn.trim(),
    scenarios,
    seed,
    repeats
  });
  if (!['classification', 'regression'].includes(result.taskType) ||
      !Number.isInteger(result.sampleCount) || result.sampleCount < 2 ||
      !result.baselineMetrics || !Array.isArray(result.scenarios) ||
      result.scenarios.length !== scenarios.length) {
    throw new Error('Stress testing service returned an invalid result');
  }

  return StressTest.create({
    ownerId: userId,
    projectId: dataset.projectId,
    modelId: model._id,
    datasetId: dataset._id,
    targetColumn: targetColumn.trim(),
    configuration: { scenarios, seed, repeats },
    taskType: result.taskType,
    sampleCount: result.sampleCount,
    baselineMetrics: result.baselineMetrics,
    scenarios: result.scenarios,
    warnings: result.warnings || []
  });
};

exports.list = async (userId, projectId) => {
  const filter = { ownerId: userId };
  if (projectId) {
    if (!mongoose.Types.ObjectId.isValid(projectId)) throw invalidInput('Invalid project ID');
    const project = await projectRepository.findByIdAndOwner(projectId, userId);
    if (!project) {
      const error = new Error('Project not found or access denied');
      error.statusCode = 404;
      throw error;
    }
    filter.projectId = projectId;
  }
  return StressTest.find(filter).sort({ createdAt: -1 }).limit(50).lean();
};

exports.get = async (userId, stressTestId) => {
  if (!mongoose.Types.ObjectId.isValid(stressTestId)) throw invalidInput('Invalid stress test ID');
  const result = await StressTest.findOne({ _id: stressTestId, ownerId: userId }).lean();
  if (!result) {
    const error = new Error('Stress test not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return result;
};
