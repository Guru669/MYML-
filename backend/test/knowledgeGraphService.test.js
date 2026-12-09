const assert = require('node:assert/strict');
const test = require('node:test');
const Project = require('../src/models/Project');
const Dataset = require('../src/models/Dataset');
const Model = require('../src/models/Model');
const TrainingRun = require('../src/models/TrainingRun');
const StressTest = require('../src/models/StressTest');
const FairnessReport = require('../src/models/FairnessReport');
const SyntheticDataRun = require('../src/models/SyntheticDataRun');
const ResearchSession = require('../src/models/ResearchSession');
const ResearchExperiment = require('../src/models/ResearchExperiment');
const knowledgeGraphService = require('../src/services/knowledgeGraphService');

const modelRecords = new Map([
  [Project, [{ _id: 'p1', name: 'Owned project', status: 'active' }]],
  [Dataset, [{ _id: 'd1', name: 'Owned data', projectId: 'p1', rowCount: 20, filePath: 'private-path' }]],
  [TrainingRun, [{ _id: 't1', projectId: 'p1', datasetId: 'd1', modelId: 'm1', status: 'completed', progress: 100 }]],
  [Model, [{ _id: 'm1', name: 'Owned model', projectId: 'p1', trainingRunId: 't1', filePath: 'private-model-path' }]],
  [StressTest, []],
  [FairnessReport, []],
  [SyntheticDataRun, []],
  [ResearchSession, []],
  [ResearchExperiment, []]
]);
const originalFinds = new Map(
  [...modelRecords.keys()].map(ModelType => [ModelType, ModelType.find])
);

test.afterEach(() => {
  for (const [ModelType, find] of originalFinds) ModelType.find = find;
});

test('knowledge graph uses only owner-scoped records and emits persisted lineage', async () => {
  for (const [ModelType, records] of modelRecords) {
    ModelType.find = filter => {
      assert.deepEqual(filter, { ownerId: 'owner-id' });
      return {
        select: fields => {
          assert.equal(fields.includes('filePath'), false);
          return {
            sort: () => ({
              limit: () => ({ lean: async () => records })
            })
          };
        }
      };
    };
  }

  const graph = await knowledgeGraphService.getGraph('owner-id');

  assert.ok(graph.nodes.some(node => node.id === 'dataset:d1'));
  assert.ok(graph.nodes.some(node => node.id === 'model:m1'));
  assert.ok(graph.edges.some(edge => edge.relation === 'trained_on'));
  assert.ok(graph.edges.some(edge => edge.relation === 'produced'));
  assert.equal(JSON.stringify(graph).includes('private-path'), false);
  assert.equal(JSON.stringify(graph).includes('private-model-path'), false);

  const datasetsOnly = await knowledgeGraphService.getGraph('owner-id', { type: 'dataset' });
  assert.deepEqual(datasetsOnly.nodes.map(node => node.type), ['dataset']);
  assert.equal(datasetsOnly.edges.length, 0);
});

test('knowledge graph rejects unsupported filters before querying records', async () => {
  await assert.rejects(
    knowledgeGraphService.getGraph('owner-id', { type: 'user' }),
    error => error.statusCode === 400
  );
  await assert.rejects(
    knowledgeGraphService.getGraph('owner-id', { search: 'x'.repeat(101) }),
    error => error.statusCode === 400
  );
});
