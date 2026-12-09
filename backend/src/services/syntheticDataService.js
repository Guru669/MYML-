const mongoose = require('mongoose');
const SyntheticDataRun = require('../models/SyntheticDataRun');
const projectRepository = require('../repositories/projectRepository');
const artifactService = require('./artifactService');
const pythonClient = require('../clients/pythonClient');

const MAX_ROWS = 500;
const DEFAULT_SEED = 42;

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function getOwnedDataset(userId, datasetId) {
  const { dataset, path: filePath } = await artifactService.getDatasetArtifact(userId, datasetId);
  const project = await projectRepository.findByIdAndOwner(dataset.projectId, userId);
  if (!project) {
    const error = new Error('Dataset project not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return { dataset, filePath };
}

exports.analyzeDataset = async (userId, datasetId) => {
  const { dataset, filePath } = await getOwnedDataset(userId, datasetId);
  const summary = await pythonClient.post('/api/v1/synthetic-data/analyze', { filePath });
  if (!Array.isArray(summary.columns) || !Number.isInteger(summary.rowCount)) {
    throw new Error('Synthetic data service returned an invalid dataset profile');
  }
  return SyntheticDataRun.create({
    ownerId: userId,
    projectId: dataset.projectId,
    sourceDatasetId: dataset._id,
    operation: 'analysis',
    configuration: {},
    summary,
    columns: summary.columns.map(column => column.name),
    rowCount: summary.rowCount
  });
};

exports.generate = async (userId, datasetId, rowCount, seed = DEFAULT_SEED) => {
  if (!Number.isInteger(rowCount) || rowCount < 1 || rowCount > MAX_ROWS) {
    throw invalidInput(`rowCount must be an integer between 1 and ${MAX_ROWS}`);
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
    throw invalidInput('seed must be an integer between 0 and 4294967295');
  }

  const { dataset, filePath } = await getOwnedDataset(userId, datasetId);
  const result = await pythonClient.post('/api/v1/synthetic-data/generate', {
    filePath,
    rowCount,
    seed
  });
  if (!Array.isArray(result.rows) || result.rows.length !== rowCount ||
      result.rowCount !== rowCount || !Array.isArray(result.columns) ||
      result.columns.length < 1 || result.columns.length > 30 ||
      result.columns.some(column => typeof column !== 'string')) {
    throw new Error('Synthetic data service returned an invalid generated dataset');
  }

  return SyntheticDataRun.create({
    ownerId: userId,
    projectId: dataset.projectId,
    sourceDatasetId: dataset._id,
    operation: 'generation',
    configuration: { rowCount, seed, method: result.method },
    summary: {
      distributionMetrics: result.distributionMetrics,
      limitations: result.limitations,
      sourceRowCount: result.sourceRowCount
    },
    columns: result.columns,
    rows: result.rows,
    rowCount: result.rowCount
  });
};

exports.listRuns = async (userId, projectId) => {
  const filter = { ownerId: userId };
  if (projectId) {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      throw invalidInput('Invalid project ID');
    }
    const project = await projectRepository.findByIdAndOwner(projectId, userId);
    if (!project) {
      const error = new Error('Project not found or access denied');
      error.statusCode = 404;
      throw error;
    }
    filter.projectId = projectId;
  }
  return SyntheticDataRun.find(filter)
    .select('-rows')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
};

exports.getRun = async (userId, runId) => {
  if (!mongoose.Types.ObjectId.isValid(runId)) throw invalidInput('Invalid synthetic data run ID');
  const run = await SyntheticDataRun.findOne({ _id: runId, ownerId: userId })
    .select('+rows')
    .lean();
  if (!run) {
    const error = new Error('Synthetic data run not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return run;
};

exports.exportXlsx = async (userId, runId) => {
  const run = await exports.getRun(userId, runId);
  if (run.operation !== 'generation') {
    throw invalidInput('Only generated datasets can be exported');
  }
  const result = await pythonClient.post('/api/v1/synthetic-data/export-xlsx', {
    columns: run.columns,
    rows: run.rows
  });
  if (typeof result.contentBase64 !== 'string') {
    throw new Error('Synthetic data service returned an invalid workbook');
  }
  return {
    filename: `synthetic-data-${run._id}.xlsx`,
    content: Buffer.from(result.contentBase64, 'base64')
  };
};

exports.MAX_ROWS = MAX_ROWS;
