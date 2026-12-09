const assert = require('node:assert/strict');
const test = require('node:test');
const DigitalTwinScenario = require('../src/models/DigitalTwinScenario');
const projectRepository = require('../src/repositories/projectRepository');
const artifactService = require('../src/services/artifactService');
const backgroundJobService = require('../src/services/backgroundJobService');
const stressTestingService = require('../src/services/stressTestingService');
const digitalTwinService = require('../src/services/digitalTwinService');

const originalCreate = DigitalTwinScenario.create;
const originalFindOneAndUpdate = DigitalTwinScenario.findOneAndUpdate;
const originalProjectLookup = projectRepository.findByIdAndOwner;
const originalDatasetLookup = artifactService.getDatasetArtifact;
const originalModelLookup = artifactService.getModelArtifact;
const originalCreateJob = backgroundJobService.createJob;
const originalStressRun = stressTestingService.run;

test.afterEach(() => {
  DigitalTwinScenario.create = originalCreate;
  DigitalTwinScenario.findOneAndUpdate = originalFindOneAndUpdate;
  projectRepository.findByIdAndOwner = originalProjectLookup;
  artifactService.getDatasetArtifact = originalDatasetLookup;
  artifactService.getModelArtifact = originalModelLookup;
  backgroundJobService.createJob = originalCreateJob;
  stressTestingService.run = originalStressRun;
});

test('digital twin simulations validate owned project resources and enqueue reproducible model runs', async () => {
  const dataset = { _id: 'dataset-id', projectId: 'project-id', columns: ['feature', 'target'] };
  const model = { _id: 'model-id', projectId: 'project-id' };
  artifactService.getDatasetArtifact = async ownerId => {
    assert.equal(ownerId, 'owner-id');
    return { dataset };
  };
  artifactService.getModelArtifact = async ownerId => {
    assert.equal(ownerId, 'owner-id');
    return { model };
  };
  projectRepository.findByIdAndOwner = async () => ({ _id: 'project-id' });
  let created;
  DigitalTwinScenario.create = async value => {
    created = { _id: 'scenario-id', ...value };
    return created;
  };
  backgroundJobService.createJob = async job => {
    assert.equal(job.type, 'digital_twin');
    assert.equal(job.payload.scenarioId, 'scenario-id');
    return { _id: 'job-id' };
  };
  DigitalTwinScenario.findOneAndUpdate = async (_filter, update) => ({
    ...created,
    jobId: update.$set.jobId
  });

  const scenario = await digitalTwinService.createScenario(
    'owner-id',
    'Feature what-if',
    'model-id',
    'dataset-id',
    'target',
    'feature_shuffle',
    'feature',
    0.2,
    11,
    2
  );

  assert.equal(scenario.status, 'queued');
  assert.equal(scenario.configuration.seed, 11);
  assert.equal(scenario.configuration.repeats, 2);
  assert.equal(scenario.configuration.assumptions.length, 2);
});

test('digital twin worker stores measured model results and links the source stress test', async () => {
  const running = {
    _id: 'scenario-id',
    ownerId: 'owner-id',
    modelId: 'model-id',
    datasetId: 'dataset-id',
    configuration: {
      kind: 'feature_shuffle',
      targetColumn: 'target',
      featureColumn: 'feature',
      severity: 0.1,
      seed: 42,
      repeats: 1
    }
  };
  let saved;
  DigitalTwinScenario.findOneAndUpdate = async (_filter, update) => {
    if (update.$set.status === 'running') return running;
    saved = update.$set;
    return { ...running, ...update.$set };
  };
  stressTestingService.run = async (...args) => {
    assert.equal(args[0], 'owner-id');
    assert.deepEqual(args[4], [{
      kind: 'feature_shuffle',
      severity: 0.1,
      column: 'feature'
    }]);
    return {
      _id: 'stress-id',
      taskType: 'classification',
      sampleCount: 20,
      baselineMetrics: { accuracy: 0.8 },
      scenarios: [{ kind: 'feature_shuffle', metrics: { accuracy: { degradation: 0.1 } } }],
      warnings: []
    };
  };

  const result = await digitalTwinService.processScenario({
    scenarioId: 'scenario-id',
    ownerId: 'owner-id'
  });

  assert.equal(result.stressTestId, 'stress-id');
  assert.equal(saved.stressTestId, 'stress-id');
  assert.equal(saved.resultSummary.sampleCount, 20);
});
