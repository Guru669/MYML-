const assert = require('node:assert/strict');
const test = require('node:test');
const TrainingRun = require('../src/models/TrainingRun');
const trainingRepository = require('../src/repositories/trainingRepository');

const originalFind = TrainingRun.find;

test.afterEach(() => {
  TrainingRun.find = originalFind;
});

test('training history is scoped by both project and owner', async () => {
  let filter;
  TrainingRun.find = query => {
    filter = query;
    return { sort: () => Promise.resolve([]) };
  };

  await trainingRepository.findByProject(
    '0123456789abcdef01234567',
    'fedcba987654321001234567'
  );

  assert.deepEqual(filter, {
    projectId: '0123456789abcdef01234567',
    ownerId: 'fedcba987654321001234567'
  });
});
