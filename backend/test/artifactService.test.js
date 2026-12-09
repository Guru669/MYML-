const assert = require('node:assert/strict');
const test = require('node:test');
const datasetRepository = require('../src/repositories/datasetRepository');
const modelRepository = require('../src/repositories/modelRepository');
const artifactService = require('../src/services/artifactService');
const datasetService = require('../src/services/datasetService');
const pythonClient = require('../src/clients/pythonClient');

const originalDatasetLookup = datasetRepository.findByIdAndOwner;
const originalModelLookup = modelRepository.findByIdAndOwner;
const originalPythonGet = pythonClient.get;

test.afterEach(() => {
  datasetRepository.findByIdAndOwner = originalDatasetLookup;
  modelRepository.findByIdAndOwner = originalModelLookup;
  pythonClient.get = originalPythonGet;
});

test('dataset artifacts are resolved only after owner-scoped lookup', async () => {
  const dataset = { _id: 'dataset-id', filePath: 'https://storage.example/datasets/data.csv' };
  datasetRepository.findByIdAndOwner = async (id, ownerId) => {
    assert.equal(id, 'dataset-id');
    assert.equal(ownerId, 'owner-id');
    return dataset;
  };

  const artifact = await artifactService.getDatasetArtifact('owner-id', 'dataset-id');

  assert.equal(artifact.dataset, dataset);
  assert.equal(artifact.path, dataset.filePath);
});

test('dataset artifacts deny resources not owned by the caller', async () => {
  datasetRepository.findByIdAndOwner = async () => null;

  await assert.rejects(
    artifactService.getDatasetArtifact('other-owner', 'dataset-id'),
    error => error.statusCode === 404
  );
});

test('dataset preview rejects a path-shaped reference instead of forwarding it', async () => {
  datasetRepository.findByIdAndOwner = async () => null;
  pythonClient.get = async () => {
    assert.fail('Python must not receive an unresolved client-supplied path');
  };

  await assert.rejects(
    datasetService.previewDataset('owner-id', '..\\private\\data.csv'),
    error => error.statusCode === 404
  );
});

test('model artifacts reject records without a stored artifact path', async () => {
  modelRepository.findByIdAndOwner = async () => ({ _id: 'model-id', filePath: '' });

  await assert.rejects(
    artifactService.getModelArtifact('owner-id', 'model-id'),
    error => error.statusCode === 404
  );
});
