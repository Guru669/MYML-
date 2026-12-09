const assert = require('node:assert/strict');
const test = require('node:test');
const FairnessReport = require('../src/models/FairnessReport');
const projectRepository = require('../src/repositories/projectRepository');
const artifactService = require('../src/services/artifactService');
const pythonClient = require('../src/clients/pythonClient');
const fairnessService = require('../src/services/fairnessService');

const originalCreate = FairnessReport.create;
const originalFindProject = projectRepository.findByIdAndOwner;
const originalGetModel = artifactService.getModelArtifact;
const originalGetDataset = artifactService.getDatasetArtifact;
const originalPythonPost = pythonClient.post;

test.afterEach(() => {
  FairnessReport.create = originalCreate;
  projectRepository.findByIdAndOwner = originalFindProject;
  artifactService.getModelArtifact = originalGetModel;
  artifactService.getDatasetArtifact = originalGetDataset;
  pythonClient.post = originalPythonPost;
});

test('fairness configuration rejects matching target and group columns before artifact access', async () => {
  artifactService.getDatasetArtifact = async () => {
    assert.fail('Invalid configuration must be rejected before resource lookup');
  };

  await assert.rejects(
    fairnessService.evaluate('owner-id', 'model-id', 'dataset-id', 'group', 'group'),
    error => error.statusCode === 400
  );
});

test('fairness service rejects group or target columns absent from the authorized dataset', async () => {
  const dataset = { _id: 'dataset-id', projectId: 'project-id', columns: ['feature', 'target'] };
  artifactService.getModelArtifact = async () => ({ model: { _id: 'model-id' }, path: 'model.pkl' });
  artifactService.getDatasetArtifact = async () => ({ dataset, path: 'dataset.csv' });

  await assert.rejects(
    fairnessService.evaluate('owner-id', 'model-id', 'dataset-id', 'target', 'missing'),
    error => error.statusCode === 400
  );
});

test('fairness results are persisted with owner-scoped model and dataset provenance', async () => {
  const model = { _id: 'model-id' };
  const dataset = { _id: 'dataset-id', projectId: 'project-id', columns: ['feature', 'group', 'target'] };
  artifactService.getModelArtifact = async (ownerId, modelId) => {
    assert.equal(ownerId, 'owner-id');
    assert.equal(modelId, 'model-id');
    return { model, path: 'owned-model.pkl' };
  };
  artifactService.getDatasetArtifact = async (ownerId, datasetId) => {
    assert.equal(ownerId, 'owner-id');
    assert.equal(datasetId, 'dataset-id');
    return { dataset, path: 'owned-data.csv' };
  };
  projectRepository.findByIdAndOwner = async () => ({ _id: 'project-id' });
  pythonClient.post = async (route, payload) => {
    assert.equal(route, '/api/v1/fairness/evaluate');
    assert.equal(payload.modelPath, 'owned-model.pkl');
    assert.equal(payload.datasetPath, 'owned-data.csv');
    return {
      taskType: 'classification',
      sampleCount: 20,
      before: { groups: [], disparities: {} },
      after: null,
      warnings: ['limitations']
    };
  };
  FairnessReport.create = async record => record;

  const report = await fairnessService.evaluate(
    'owner-id',
    'model-id',
    'dataset-id',
    'target',
    'group',
    5,
    '1',
    0.6
  );

  assert.equal(report.ownerId, 'owner-id');
  assert.equal(report.modelId, model._id);
  assert.equal(report.datasetId, dataset._id);
  assert.equal(report.results.sampleCount, 20);
  assert.equal(report.configuration.threshold, 0.6);
});
