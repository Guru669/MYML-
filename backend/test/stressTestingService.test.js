const assert = require('node:assert/strict');
const test = require('node:test');
const StressTest = require('../src/models/StressTest');
const projectRepository = require('../src/repositories/projectRepository');
const artifactService = require('../src/services/artifactService');
const pythonClient = require('../src/clients/pythonClient');
const stressTestingService = require('../src/services/stressTestingService');

const originalCreate = StressTest.create;
const originalFindProject = projectRepository.findByIdAndOwner;
const originalGetModel = artifactService.getModelArtifact;
const originalGetDataset = artifactService.getDatasetArtifact;
const originalPythonPost = pythonClient.post;

test.afterEach(() => {
  StressTest.create = originalCreate;
  projectRepository.findByIdAndOwner = originalFindProject;
  artifactService.getModelArtifact = originalGetModel;
  artifactService.getDatasetArtifact = originalGetDataset;
  pythonClient.post = originalPythonPost;
});

test('invalid stress configurations are rejected before resource access', async () => {
  artifactService.getModelArtifact = async () => {
    assert.fail('Invalid configuration must be rejected before model lookup');
  };

  await assert.rejects(
    stressTestingService.run(
      'owner-id',
      'model-id',
      'dataset-id',
      'target',
      [{ kind: 'unsupported', severity: 0.1 }],
      42,
      1
    ),
    error => error.statusCode === 400
  );
});

test('stress results persist only after owner-scoped model and dataset resolution', async () => {
  const model = { _id: 'model-id' };
  const dataset = { _id: 'dataset-id', projectId: 'project-id' };
  artifactService.getModelArtifact = async (ownerId, modelId) => {
    assert.equal(ownerId, 'owner-id');
    assert.equal(modelId, 'model-id');
    return { model, path: 'owned-model.pkl' };
  };
  artifactService.getDatasetArtifact = async (ownerId, datasetId) => {
    assert.equal(ownerId, 'owner-id');
    assert.equal(datasetId, 'dataset-id');
    return { dataset, path: 'owned-dataset.csv' };
  };
  projectRepository.findByIdAndOwner = async () => ({ _id: 'project-id' });
  pythonClient.post = async (route, payload) => {
    assert.equal(route, '/api/v1/stress-testing/run');
    assert.equal(payload.modelPath, 'owned-model.pkl');
    assert.equal(payload.datasetPath, 'owned-dataset.csv');
    return {
      taskType: 'classification',
      sampleCount: 10,
      baselineMetrics: { accuracy: 1 },
      scenarios: [{ kind: 'gaussian_noise', severity: 0.1, metrics: {} }],
      warnings: []
    };
  };
  StressTest.create = async record => record;

  const run = await stressTestingService.run(
    'owner-id',
    'model-id',
    'dataset-id',
    'target',
    [{ kind: 'gaussian_noise', severity: 0.1 }],
    42,
    1
  );

  assert.equal(run.ownerId, 'owner-id');
  assert.equal(run.modelId, model._id);
  assert.equal(run.datasetId, dataset._id);
  assert.equal(run.baselineMetrics.accuracy, 1);
});
