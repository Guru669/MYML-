const assert = require('node:assert/strict');
const test = require('node:test');
const ResearchExperiment = require('../src/models/ResearchExperiment');
const ResearchSession = require('../src/models/ResearchSession');
const StressTest = require('../src/models/StressTest');
const projectRepository = require('../src/repositories/projectRepository');
const artifactService = require('../src/services/artifactService');
const stressTestingService = require('../src/services/stressTestingService');
const backgroundJobService = require('../src/services/backgroundJobService');
const researchService = require('../src/services/researchService');

const originalSessionCreate = ResearchSession.create;
const originalSessionFind = ResearchSession.findOne;
const originalSessionFindExperiments = ResearchExperiment.find;
const originalExperimentCreate = ResearchExperiment.create;
const originalExperimentFindOneAndUpdate = ResearchExperiment.findOneAndUpdate;
const originalProjectLookup = projectRepository.findByIdAndOwner;
const originalDatasetLookup = artifactService.getDatasetArtifact;
const originalModelLookup = artifactService.getModelArtifact;
const originalStressRun = stressTestingService.run;
const originalStressTestFind = StressTest.find;
const originalCreateJob = backgroundJobService.createJob;

test.afterEach(() => {
  ResearchSession.create = originalSessionCreate;
  ResearchSession.findOne = originalSessionFind;
  ResearchExperiment.find = originalSessionFindExperiments;
  ResearchExperiment.create = originalExperimentCreate;
  ResearchExperiment.findOneAndUpdate = originalExperimentFindOneAndUpdate;
  projectRepository.findByIdAndOwner = originalProjectLookup;
  artifactService.getDatasetArtifact = originalDatasetLookup;
  artifactService.getModelArtifact = originalModelLookup;
  stressTestingService.run = originalStressRun;
  StressTest.find = originalStressTestFind;
  backgroundJobService.createJob = originalCreateJob;
});

test('research sessions cite authorized records and keep suggestions visibly proposed', async () => {
  const dataset = {
    _id: 'dataset-id',
    projectId: 'project-id',
    name: 'Owned dataset',
    rowCount: 40,
    columns: ['feature', 'target'],
    qualityScore: 70
  };
  const model = { _id: 'model-id', name: 'Owned model', type: 'classification', metrics: { accuracy: 0.8 } };
  artifactService.getDatasetArtifact = async ownerId => {
    assert.equal(ownerId, 'owner-id');
    return { dataset, path: 'owned-data.csv' };
  };
  artifactService.getModelArtifact = async ownerId => {
    assert.equal(ownerId, 'owner-id');
    return { model, path: 'owned-model.pkl' };
  };
  projectRepository.findByIdAndOwner = async () => ({ _id: 'project-id' });
  ResearchSession.create = async value => value;

  const session = await researchService.createSession('owner-id', 'dataset-id', 'model-id', 'Assess robustness');

  assert.deepEqual(session.evidence.sourceRefs, ['dataset:dataset-id', 'model:model-id']);
  assert.ok(session.suggestions.every(suggestion => Array.isArray(suggestion.evidenceRefs)));
  assert.ok(session.suggestions.some(suggestion => suggestion.executable === true));
  assert.ok(session.suggestions.some(suggestion => suggestion.executable === false));
  assert.equal(session.evidence.dataset.rowCount, 40);
});

test('experiment plans remain pending until approved, then execute as a queued validated job', async () => {
  const session = {
    _id: 'aaaaaaaaaaaaaaaaaaaaaaaa',
    ownerId: 'owner-id',
    projectId: 'project-id',
    modelId: 'model-id',
    datasetId: 'dataset-id',
    evidence: { dataset: { columns: ['feature', 'target'] } },
    suggestions: [{ id: 'robustness-check', executable: true, planType: 'stress_test', evidenceRefs: ['dataset:dataset-id'] }]
  };
  ResearchSession.findOne = async () => session;
  ResearchExperiment.create = async value => value;
  let queuedExperiment;
  ResearchExperiment.findOneAndUpdate = async (_filter, update) => {
    if (update.$set.status === 'queued') {
      queuedExperiment = { _id: '0123456789abcdef01234567', ...update.$set, plan: {
        targetColumn: 'target',
        scenarios: [{ kind: 'feature_shuffle', severity: 0.1, column: 'feature' }],
        seed: 42,
        repeats: 1
      }, ownerId: 'owner-id' };
      return queuedExperiment;
    }
    if (update.$set.jobId) return { ...queuedExperiment, jobId: update.$set.jobId };
    return null;
  };
  backgroundJobService.createJob = async job => {
    assert.equal(job.type, 'research_experiment');
    assert.equal(job.payload.experimentId, queuedExperiment._id);
    return { _id: 'job-id' };
  };
  stressTestingService.run = async () => {
    assert.fail('Approval must queue work instead of executing in the request');
  };

  const plan = await researchService.createExperiment(
    'owner-id',
    'aaaaaaaaaaaaaaaaaaaaaaaa',
    'robustness-check',
    'target',
    'feature',
    0.1
  );
  assert.equal(plan.status, 'pending_approval');

  const experimentId = '0123456789abcdef01234567';
  const approved = await researchService.approveExperiment('owner-id', experimentId);
  assert.equal(approved.status, 'queued');
  assert.equal(approved.jobId, 'job-id');

  const runningExperiment = { ...queuedExperiment, status: 'running', modelId: 'model-id', datasetId: 'dataset-id' };
  const completedExperiment = { ...runningExperiment, status: 'completed', stressTestId: 'stress-id' };
  ResearchExperiment.findOneAndUpdate = async (_filter, update) => {
    if (update.$set.status === 'running') return runningExperiment;
    assert.equal(update.$set.status, 'completed');
    return completedExperiment;
  };
  stressTestingService.run = async (...args) => {
    assert.equal(args[0], 'owner-id');
    assert.equal(args[3], 'target');
    return { _id: 'stress-id' };
  };

  const completedResult = await researchService.processApprovedExperiment({
    experimentId,
    ownerId: 'owner-id'
  });
  assert.equal(completedResult.experimentId, experimentId);
  assert.equal(completedResult.stressTestId, 'stress-id');
});

test('research results expose only stress tests owned by the requesting user', async () => {
  ResearchSession.findOne = filter => {
    assert.equal(filter.ownerId, 'owner-id');
    return { lean: async () => ({ _id: 'session-id', evidence: {}, suggestions: [] }) };
  };
  ResearchExperiment.find = () => ({
    sort: () => ({
      lean: async () => [{
        _id: 'experiment-id',
        stressTestId: 'foreign-stress-test-id'
      }]
    })
  });
  StressTest.find = filter => {
    assert.equal(filter.ownerId, 'owner-id');
    return {
      select: () => ({
        lean: async () => []
      })
    };
  };

  const session = await researchService.getSession('owner-id', '0123456789abcdef01234567');

  assert.equal(session.experiments[0].result, null);
});
