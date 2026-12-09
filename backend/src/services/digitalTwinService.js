const mongoose = require('mongoose');
const DigitalTwinScenario = require('../models/DigitalTwinScenario');
const projectRepository = require('../repositories/projectRepository');
const artifactService = require('./artifactService');
const stressTestingService = require('./stressTestingService');
const backgroundJobService = require('./backgroundJobService');

const MAX_SEED = 4294967295;
const SCENARIO_KINDS = new Set(['gaussian_noise', 'feature_shuffle']);

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function notFound() {
  const error = new Error('Digital twin scenario not found or access denied');
  error.statusCode = 404;
  return error;
}

exports.createScenario = async (
  ownerId,
  name,
  modelId,
  datasetId,
  targetColumn,
  kind,
  featureColumn,
  severity,
  seed,
  repeats
) => {
  if (typeof name !== 'string' || name.trim().length < 3 || name.trim().length > 100) {
    throw invalidInput('Scenario name must be between 3 and 100 characters');
  }
  if (typeof targetColumn !== 'string' || !targetColumn.trim() || targetColumn.length > 128) {
    throw invalidInput('A target column of at most 128 characters is required');
  }
  if (!SCENARIO_KINDS.has(kind)) throw invalidInput('Unsupported simulation scenario');
  if (kind === 'feature_shuffle' &&
      (typeof featureColumn !== 'string' || !featureColumn.trim() ||
       featureColumn.length > 128 || featureColumn === targetColumn)) {
    throw invalidInput('Choose a feature column different from the target');
  }
  if (typeof severity !== 'number' || !Number.isFinite(severity) ||
      severity < 0.01 || severity > 0.5) {
    throw invalidInput('Severity must be between 0.01 and 0.5');
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
    throw invalidInput(`Seed must be an integer between 0 and ${MAX_SEED}`);
  }
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > 3) {
    throw invalidInput('Repeats must be between 1 and 3');
  }

  const [{ model }, { dataset }] = await Promise.all([
    artifactService.getModelArtifact(ownerId, modelId),
    artifactService.getDatasetArtifact(ownerId, datasetId)
  ]);
  if (model.projectId.toString() !== dataset.projectId.toString()) {
    throw invalidInput('Model and dataset must belong to the same project');
  }
  const project = await projectRepository.findByIdAndOwner(dataset.projectId, ownerId);
  if (!project) throw notFound();
  if (!dataset.columns.includes(targetColumn) ||
      (kind === 'feature_shuffle' && !dataset.columns.includes(featureColumn))) {
    throw invalidInput('Target and feature columns must exist in the selected dataset');
  }

  const scenario = await DigitalTwinScenario.create({
    ownerId,
    projectId: dataset.projectId,
    modelId: model._id,
    datasetId: dataset._id,
    name: name.trim(),
    configuration: {
      kind,
      targetColumn,
      featureColumn: kind === 'feature_shuffle' ? featureColumn : undefined,
      severity,
      seed,
      repeats,
      assumptions: [
        'The selected dataset is used as the simulation population.',
        'The perturbation is a controlled model-input change, not a physical-system model.'
      ]
    },
    status: 'queued'
  });

  try {
    const job = await backgroundJobService.createJob({
      ownerId,
      projectId: dataset.projectId,
      type: 'digital_twin',
      payload: { scenarioId: scenario._id.toString(), ownerId: ownerId.toString() }
    });
    const queuedScenario = await DigitalTwinScenario.findOneAndUpdate(
      { _id: scenario._id, ownerId },
      { $set: { jobId: job._id } },
      { new: true }
    );
    if (!queuedScenario) throw new Error('Digital twin scenario could not be updated after queueing');
    return queuedScenario;
  } catch (error) {
    await DigitalTwinScenario.findOneAndUpdate(
      { _id: scenario._id, ownerId, status: 'queued' },
      {
        $set: {
          status: 'failed',
          error: 'Could not queue the simulation scenario.',
          completedAt: new Date()
        }
      }
    );
    throw error;
  }
};

exports.processScenario = async payload => {
  const scenario = await DigitalTwinScenario.findOneAndUpdate(
    { _id: payload.scenarioId, ownerId: payload.ownerId, status: 'queued' },
    { $set: { status: 'running' } },
    { new: true }
  );
  if (!scenario) throw new Error('Queued simulation scenario is no longer available');

  const { kind, targetColumn, featureColumn, severity, seed, repeats } = scenario.configuration;
  const stressScenario = { kind, severity };
  if (kind === 'feature_shuffle') stressScenario.column = featureColumn;

  try {
    const stressTest = await stressTestingService.run(
      scenario.ownerId,
      scenario.modelId,
      scenario.datasetId,
      targetColumn,
      [stressScenario],
      seed,
      repeats
    );
    const resultSummary = {
      taskType: stressTest.taskType,
      sampleCount: stressTest.sampleCount,
      baselineMetrics: stressTest.baselineMetrics,
      scenarios: stressTest.scenarios,
      warnings: stressTest.warnings
    };
    const completed = await DigitalTwinScenario.findOneAndUpdate(
      { _id: scenario._id, ownerId: scenario.ownerId, status: 'running' },
      {
        $set: {
          status: 'completed',
          stressTestId: stressTest._id,
          resultSummary,
          completedAt: new Date()
        },
        $unset: { error: 1 }
      },
      { new: true }
    );
    if (!completed) throw new Error('Simulation result could not be persisted');
    return { scenarioId: scenario._id.toString(), stressTestId: stressTest._id.toString() };
  } catch (error) {
    await DigitalTwinScenario.findOneAndUpdate(
      { _id: scenario._id, ownerId: scenario.ownerId, status: 'running' },
      {
        $set: {
          status: 'failed',
          error: error.statusCode && error.statusCode < 500
            ? error.message
            : 'Simulation failed; consult service logs.',
          completedAt: new Date()
        }
      }
    );
    throw error;
  }
};

exports.markScenarioFailed = async (payload, reason) => {
  if (!payload?.scenarioId || !payload?.ownerId) return null;
  return DigitalTwinScenario.findOneAndUpdate(
    {
      _id: payload.scenarioId,
      ownerId: payload.ownerId,
      status: { $in: ['queued', 'running'] }
    },
    { $set: { status: 'failed', error: reason, completedAt: new Date() } },
    { new: true }
  );
};

exports.listScenarios = async ownerId => DigitalTwinScenario.find({ ownerId })
  .sort({ createdAt: -1 })
  .limit(50)
  .lean();

exports.getScenario = async (ownerId, scenarioId) => {
  if (!mongoose.Types.ObjectId.isValid(scenarioId)) throw invalidInput('Invalid scenario ID');
  const scenario = await DigitalTwinScenario.findOne({ _id: scenarioId, ownerId }).lean();
  if (!scenario) throw notFound();
  return scenario;
};
