const mongoose = require('mongoose');
const FairnessReport = require('../models/FairnessReport');
const projectRepository = require('../repositories/projectRepository');
const artifactService = require('./artifactService');
const pythonClient = require('../clients/pythonClient');

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

exports.evaluate = async (
  userId,
  modelId,
  datasetId,
  targetColumn,
  groupColumn,
  minGroupSize = 5,
  positiveLabel,
  threshold
) => {
  if (typeof targetColumn !== 'string' || !targetColumn.trim() || targetColumn.length > 128 ||
      typeof groupColumn !== 'string' || !groupColumn.trim() || groupColumn.length > 128) {
    throw invalidInput('Target and group columns are required and must be at most 128 characters');
  }
  if (targetColumn === groupColumn) throw invalidInput('Target and group columns must be different');
  if (!Number.isInteger(minGroupSize) || minGroupSize < 5 || minGroupSize > 100) {
    throw invalidInput('minGroupSize must be an integer between 5 and 100');
  }
  if (positiveLabel !== undefined && (typeof positiveLabel !== 'string' || positiveLabel.length > 80)) {
    throw invalidInput('positiveLabel must be a string of at most 80 characters');
  }
  if (threshold !== undefined && (typeof threshold !== 'number' || !Number.isFinite(threshold) ||
      threshold < 0 || threshold > 1)) {
    throw invalidInput('threshold must be a number between 0 and 1');
  }

  const [{ model, path: modelPath }, { dataset, path: datasetPath }] = await Promise.all([
    artifactService.getModelArtifact(userId, modelId),
    artifactService.getDatasetArtifact(userId, datasetId)
  ]);
  if (!Array.isArray(dataset.columns) ||
      !dataset.columns.includes(targetColumn) ||
      !dataset.columns.includes(groupColumn)) {
    throw invalidInput('Target and group columns must exist in the selected dataset');
  }
  const project = await projectRepository.findByIdAndOwner(dataset.projectId, userId);
  if (!project) {
    const error = new Error('Dataset project not found or access denied');
    error.statusCode = 404;
    throw error;
  }

  const result = await pythonClient.post('/api/v1/fairness/evaluate', {
    modelPath,
    datasetPath,
    targetColumn,
    groupColumn,
    minGroupSize,
    positiveLabel,
    threshold
  });
  if (!['classification', 'regression'].includes(result.taskType) ||
      !Number.isInteger(result.sampleCount) ||
      !result.before || !Array.isArray(result.before.groups) ||
      !Array.isArray(result.warnings)) {
    throw new Error('Fairness service returned an invalid evaluation result');
  }

  return FairnessReport.create({
    ownerId: userId,
    projectId: dataset.projectId,
    modelId: model._id,
    datasetId: dataset._id,
    targetColumn,
    groupColumn,
    configuration: { minGroupSize, positiveLabel, threshold },
    results: result
  });
};

exports.list = async (userId, projectId) => {
  const filter = { ownerId: userId };
  if (projectId) {
    if (!mongoose.Types.ObjectId.isValid(projectId)) throw invalidInput('Invalid project ID');
    const project = await projectRepository.findByIdAndOwner(projectId, userId);
    if (!project) {
      const error = new Error('Project not found or access denied');
      error.statusCode = 404;
      throw error;
    }
    filter.projectId = projectId;
  }
  return FairnessReport.find(filter).sort({ createdAt: -1 }).limit(50).lean();
};

exports.get = async (userId, reportId) => {
  if (!mongoose.Types.ObjectId.isValid(reportId)) throw invalidInput('Invalid fairness report ID');
  const report = await FairnessReport.findOne({ _id: reportId, ownerId: userId }).lean();
  if (!report) {
    const error = new Error('Fairness report not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return report;
};
