const mongoose = require('mongoose');
const ResearchSession = require('../models/ResearchSession');
const ResearchExperiment = require('../models/ResearchExperiment');
const StressTest = require('../models/StressTest');
const projectRepository = require('../repositories/projectRepository');
const artifactService = require('./artifactService');
const stressTestingService = require('./stressTestingService');
const backgroundJobService = require('./backgroundJobService');

const MAX_QUESTION_LENGTH = 500;

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function createSuggestions(dataset, model) {
  const sourceRefs = [`dataset:${dataset._id}`, `model:${model._id}`];
  const suggestions = [{
    id: 'robustness-check',
    title: 'Measure sensitivity to a feature perturbation',
    rationale: 'A controlled feature-shuffle test can quantify how selected-dataset metrics change when one feature relationship is disrupted.',
    evidenceRefs: sourceRefs,
    executable: true,
    planType: 'stress_test'
  }];
  if (Number.isFinite(dataset.rowCount) && dataset.rowCount < 100) {
    suggestions.push({
      id: 'sample-size-review',
      title: 'Review the validation sample size',
      rationale: `The selected dataset contains ${dataset.rowCount} rows; group and holdout metrics may be unstable at this size.`,
      evidenceRefs: [`dataset:${dataset._id}`],
      executable: false
    });
  }
  if (Number.isFinite(dataset.qualityScore) && dataset.qualityScore < 80) {
    suggestions.push({
      id: 'data-quality-review',
      title: 'Review the source data quality before interpreting model metrics',
      rationale: `The stored dataset quality score is ${dataset.qualityScore}/100.`,
      evidenceRefs: [`dataset:${dataset._id}`],
      executable: false
    });
  }
  if (model.metrics && Object.keys(model.metrics).length) {
    suggestions.push({
      id: 'metric-context-review',
      title: 'Compare training metrics with a separate evaluation dataset',
      rationale: 'The model has persisted training metrics; those metrics alone do not establish generalization to new data.',
      evidenceRefs: [`model:${model._id}`],
      executable: false
    });
  }
  return suggestions;
}

exports.createSession = async (userId, datasetId, modelId, question) => {
  if (typeof question !== 'string' || !question.trim() || question.length > MAX_QUESTION_LENGTH) {
    throw invalidInput(`question is required and must be at most ${MAX_QUESTION_LENGTH} characters`);
  }
  const [{ dataset }, { model }] = await Promise.all([
    artifactService.getDatasetArtifact(userId, datasetId),
    artifactService.getModelArtifact(userId, modelId)
  ]);
  const project = await projectRepository.findByIdAndOwner(dataset.projectId, userId);
  if (!project) {
    const error = new Error('Dataset project not found or access denied');
    error.statusCode = 404;
    throw error;
  }

  const evidence = {
    capturedAt: new Date(),
    dataset: {
      id: dataset._id,
      name: dataset.name,
      rowCount: dataset.rowCount,
      columns: dataset.columns,
      qualityScore: dataset.qualityScore
    },
    model: {
      id: model._id,
      name: model.name,
      algorithm: model.algorithm,
      taskType: model.type,
      metrics: model.metrics || {}
    },
    sourceRefs: [`dataset:${dataset._id}`, `model:${model._id}`]
  };

  return ResearchSession.create({
    ownerId: userId,
    projectId: dataset.projectId,
    datasetId: dataset._id,
    modelId: model._id,
    question: question.trim(),
    evidence,
    suggestions: createSuggestions(dataset, model)
  });
};

exports.listSessions = async (userId) => ResearchSession.find({ ownerId: userId })
  .select('-evidence')
  .sort({ createdAt: -1 })
  .limit(50)
  .lean();

exports.getSession = async (userId, sessionId) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) throw invalidInput('Invalid research session ID');
  const session = await ResearchSession.findOne({ _id: sessionId, ownerId: userId }).lean();
  if (!session) {
    const error = new Error('Research session not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  const experiments = await ResearchExperiment.find({
    ownerId: userId,
    researchSessionId: session._id
  }).sort({ createdAt: -1 }).lean();
  const stressTestIds = experiments.map(experiment => experiment.stressTestId).filter(Boolean);
  const stressTests = stressTestIds.length
    ? await StressTest.find({ _id: { $in: stressTestIds }, ownerId: userId })
      .select('taskType sampleCount baselineMetrics scenarios warnings')
      .lean()
    : [];
  const stressTestsById = new Map(stressTests.map(result => [result._id.toString(), result]));
  return {
    ...session,
    experiments: experiments.map(experiment => ({
      ...experiment,
      result: experiment.stressTestId
        ? stressTestsById.get(experiment.stressTestId.toString()) || null
        : null
    }))
  };
};

exports.createExperiment = async (userId, sessionId, suggestionId, targetColumn, featureColumn, severity = 0.1) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) throw invalidInput('Invalid research session ID');
  const session = await ResearchSession.findOne({ _id: sessionId, ownerId: userId });
  if (!session) {
    const error = new Error('Research session not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  const suggestion = session.suggestions.find(item => item.id === suggestionId && item.executable);
  if (!suggestion || suggestion.planType !== 'stress_test') {
    throw invalidInput('Select a supported experiment suggestion');
  }
  if (!session.evidence.dataset.columns.includes(targetColumn) ||
      !session.evidence.dataset.columns.includes(featureColumn) ||
      targetColumn === featureColumn) {
    throw invalidInput('Target and feature columns must exist and be different');
  }
  if (typeof severity !== 'number' || !Number.isFinite(severity) ||
      severity < 0.01 || severity > 0.5) {
    throw invalidInput('severity must be between 0.01 and 0.5');
  }

  return ResearchExperiment.create({
    ownerId: userId,
    projectId: session.projectId,
    researchSessionId: session._id,
    modelId: session.modelId,
    datasetId: session.datasetId,
    suggestionId,
    plan: {
      kind: 'stress_test',
      targetColumn,
      scenarios: [{ kind: 'feature_shuffle', column: featureColumn, severity }],
      seed: 42,
      repeats: 1,
      evidenceRefs: suggestion.evidenceRefs
    },
    status: 'pending_approval'
  });
};

exports.approveExperiment = async (userId, experimentId) => {
  if (!mongoose.Types.ObjectId.isValid(experimentId)) throw invalidInput('Invalid experiment ID');
  const experiment = await ResearchExperiment.findOneAndUpdate(
    { _id: experimentId, ownerId: userId, status: 'pending_approval' },
    {
      $set: {
        status: 'queued',
        approvedAt: new Date(),
        approvedBy: userId
      }
    },
    { new: true }
  );
  if (!experiment) {
    const existing = await ResearchExperiment.findOne({ _id: experimentId, ownerId: userId }).select('status');
    if (!existing) {
      const error = new Error('Experiment not found or access denied');
      error.statusCode = 404;
      throw error;
    }
    const error = new Error('Only experiments awaiting approval can be approved');
    error.statusCode = 409;
    throw error;
  }

  try {
    const job = await backgroundJobService.createJob({
      ownerId: userId,
      projectId: experiment.projectId,
      type: 'research_experiment',
      payload: {
        experimentId: experiment._id.toString(),
        ownerId: userId.toString()
      }
    });
    const updated = await ResearchExperiment.findOneAndUpdate(
      { _id: experiment._id, ownerId: userId },
      { $set: { jobId: job._id } },
      { new: true }
    );
    if (!updated) throw new Error('Approved experiment could not be updated');
    return updated;
  } catch (error) {
    await ResearchExperiment.findOneAndUpdate(
      { _id: experiment._id, ownerId: userId, status: 'queued' },
      {
        $set: {
          status: 'failed',
          error: 'Could not queue the approved experiment.',
          completedAt: new Date()
        }
      }
    );
    throw error;
  }
};

exports.processApprovedExperiment = async (payload) => {
  const experiment = await ResearchExperiment.findOneAndUpdate(
    {
      _id: payload.experimentId,
      ownerId: payload.ownerId,
      status: 'queued'
    },
    { $set: { status: 'running' } },
    { new: true }
  );
  if (!experiment) throw new Error('Approved experiment is no longer available to run');

  try {
    const result = await stressTestingService.run(
      experiment.ownerId,
      experiment.modelId,
      experiment.datasetId,
      experiment.plan.targetColumn,
      experiment.plan.scenarios,
      experiment.plan.seed,
      experiment.plan.repeats
    );
    const completed = await ResearchExperiment.findOneAndUpdate(
      { _id: experiment._id, ownerId: experiment.ownerId, status: 'running' },
      {
        $set: {
          status: 'completed',
          stressTestId: result._id,
          completedAt: new Date()
        },
        $unset: { error: 1 }
      },
      { new: true }
    );
    if (!completed) throw new Error('Completed experiment could not be persisted');
    return { experimentId: experiment._id.toString(), stressTestId: result._id.toString() };
  } catch (error) {
    await ResearchExperiment.findOneAndUpdate(
      { _id: experiment._id, ownerId: experiment.ownerId, status: 'running' },
      {
        $set: {
          status: 'failed',
          error: error.statusCode && error.statusCode < 500
            ? error.message
            : 'Experiment execution failed; consult service logs.',
          completedAt: new Date()
        }
      }
    );
    throw error;
  }
};

exports.markExperimentFailed = async (payload, reason) => {
  if (!payload?.experimentId || !payload?.ownerId) return null;
  return ResearchExperiment.findOneAndUpdate(
    {
      _id: payload.experimentId,
      ownerId: payload.ownerId,
      status: { $in: ['queued', 'running'] }
    },
    {
      $set: {
        status: 'failed',
        error: reason,
        completedAt: new Date()
      }
    },
    { new: true }
  );
};
