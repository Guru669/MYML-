const mongoose = require('mongoose');
const assistantRepository = require('../repositories/assistantRepository');
const llmService = require('./llmService');
const projectRepository = require('../repositories/projectRepository');
const env = require('../config/env');

exports.ask = async (userId, projectId, message) => {
  let context = {};
  const validProjectId = (projectId && mongoose.Types.ObjectId.isValid(projectId)) ? projectId : null;

  if (validProjectId) {
    try {
      const project = await projectRepository.findByIdAndOwner(validProjectId, userId);
      if (project) context = { project };
    } catch (e) {
      console.warn('Could not fetch project context:', e.message);
    }
  }

  const result = await llmService.chat(message, { ...context, apiKey: env.GROQ_API_KEY });

  const responseText = (typeof result === 'string' ? result : (result?.response || result?.message || result?.text || result?.choices?.[0]?.message?.content)) || 'I am sorry, I could not process your query right now.';

  if (userId) {
    try {
      await assistantRepository.create({
        projectId: validProjectId,
        ownerId: userId,
        message,
        response: responseText,
        context
      });
    } catch (err) {
      console.warn('Could not save assistant log to database:', err.message);
    }
  }

  return {
    ...((typeof result === 'object' && result) || {}),
    response: responseText
  };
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
