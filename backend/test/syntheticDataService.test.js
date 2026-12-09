const assert = require('node:assert/strict');
const test = require('node:test');
const SyntheticDataRun = require('../src/models/SyntheticDataRun');
const projectRepository = require('../src/repositories/projectRepository');
const artifactService = require('../src/services/artifactService');
const pythonClient = require('../src/clients/pythonClient');
const syntheticDataService = require('../src/services/syntheticDataService');

const originalCreate = SyntheticDataRun.create;
const originalFindProject = projectRepository.findByIdAndOwner;
const originalGetDataset = artifactService.getDatasetArtifact;
const originalPythonPost = pythonClient.post;

test.afterEach(() => {
  SyntheticDataRun.create = originalCreate;
  projectRepository.findByIdAndOwner = originalFindProject;
  artifactService.getDatasetArtifact = originalGetDataset;
  pythonClient.post = originalPythonPost;
});

test('generation rejects oversized requests before resolving or reading artifacts', async () => {
  artifactService.getDatasetArtifact = async () => {
    assert.fail('Invalid requests must be rejected before resource lookup');
  };

  await assert.rejects(
    syntheticDataService.generate('owner-id', 'dataset-id', 501, 7),
    error => error.statusCode === 400
  );
});

test('generation persists the authorized source, bounded config, and measured result', async () => {
  const dataset = { _id: 'dataset-id', projectId: 'project-id' };
  artifactService.getDatasetArtifact = async (ownerId, datasetId) => {
    assert.equal(ownerId, 'owner-id');
    assert.equal(datasetId, 'dataset-id');
    return { dataset, path: 'owned-data.csv' };
  };
  projectRepository.findByIdAndOwner = async (projectId, ownerId) => {
    assert.equal(projectId, 'project-id');
    assert.equal(ownerId, 'owner-id');
    return { _id: projectId };
  };
  pythonClient.post = async (route, payload) => {
    assert.equal(route, '/api/v1/synthetic-data/generate');
    assert.equal(payload.filePath, 'owned-data.csv');
    return {
      columns: ['feature'],
      rows: [{ feature: 2 }],
      rowCount: 1,
      sourceRowCount: 3,
      seed: 7,
      method: 'independent_marginal_sampling',
      distributionMetrics: { feature: { type: 'numeric' } },
      limitations: ['sample limitation']
    };
  };
  SyntheticDataRun.create = async record => record;

  const run = await syntheticDataService.generate('owner-id', 'dataset-id', 1, 7);

  assert.equal(run.ownerId, 'owner-id');
  assert.equal(run.sourceDatasetId, dataset._id);
  assert.deepEqual(run.configuration, { rowCount: 1, seed: 7, method: 'independent_marginal_sampling' });
  assert.deepEqual(run.rows, [{ feature: 2 }]);
  assert.equal(run.summary.sourceRowCount, 3);
});
