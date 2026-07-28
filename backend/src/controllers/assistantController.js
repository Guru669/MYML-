const assistantService = require('../services/assistantService');

exports.ask = async (req, res, next) => {
  try {
    const { projectId, message } = req.body;
    const response = await assistantService.ask(req.user._id, projectId, message);
    res.status(200).json(response);
  } catch (err) { next(err); }
};

exports.getHistory = async (req, res, next) => {
  try {
    const history = await assistantService.getChatHistory(req.user._id, req.params.projectId);
    res.status(200).json(history);
  } catch (err) { next(err); }
};

exports.getRecommendations = async (req, res, next) => {
  try {
    const { datasetId, problemType } = req.body;
    const recommendations = await assistantService.getRecommendations(req.user._id, datasetId, problemType);
    res.status(200).json(recommendations);
  } catch (err) { next(err); }
};
