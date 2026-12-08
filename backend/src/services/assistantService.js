const mongoose = require('mongoose');
const assistantRepository = require('../repositories/assistantRepository');
const llmService = require('./llmService');
const projectRepository = require('../repositories/projectRepository');

exports.ask = async (userId, projectId, message) => {
  let context = {};
  const validProjectId = (projectId && mongoose.Types.ObjectId.isValid(projectId)) ? projectId : null;

  if (validProjectId) {
    const project = await projectRepository.findByIdAndOwner(validProjectId, userId);
    context = { project };
  }

  const result = await llmService.chat(message, context);

  await assistantRepository.create({
    projectId: validProjectId,
    ownerId: userId,
    message,
    response: result.response || result.message || 'No response',
    context
  });

  return result;
};

exports.getChatHistory = async (userId, projectId) => {
  return assistantRepository.findByProject(projectId);
};

exports.getRecommendations = async (userId, datasetId, problemType) => {
  const dataset = await require('../repositories/datasetRepository').findByIdAndOwner(datasetId, userId);
  if (!dataset) {
    const error = new Error('Dataset not found');
    error.statusCode = 404;
    throw error;
  }

  const profile = {
    name: dataset.name,
    rowCount: dataset.rowCount,
    columns: dataset.columns,
    qualityScore: dataset.qualityScore,
  };

  return require('../clients/pythonClient').post('/api/v1/assistant/recommend', {
    dataset_profile: profile,
    problem_type: problemType
  });
};
