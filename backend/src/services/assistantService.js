 const assistantRepository = require('../repositories/assistantRepository');
const llmService = require('./llmService');
const projectRepository = require('../repositories/projectRepository');

exports.ask = async (userId, projectId, message) => {
  let context = {};
  if (projectId) {
    const project = await projectRepository.findByIdAndOwner(projectId, userId);
    context = { project };
  }

  const result = await llmService.chat(message, context);

  await assistantRepository.create({
    projectId,
    ownerId: userId,
    message,
    response: result.response,
    context
  });

  return result;
};

exports.getChatHistory = async (userId, projectId) => {
  return assistantRepository.findByProject(projectId);
};

exports.getRecommendations = async (userId, datasetId, problemType) => {
  const dataset = await require('../repositories/datasetRepository').findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found');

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
