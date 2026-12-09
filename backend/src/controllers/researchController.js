const researchService = require('../services/researchService');

exports.createSession = async (req, res, next) => {
  try {
    const { datasetId, modelId, question } = req.body;
    res.status(201).json(await researchService.createSession(req.user._id, datasetId, modelId, question));
  } catch (error) {
    next(error);
  }
};

exports.listSessions = async (req, res, next) => {
  try {
    res.status(200).json(await researchService.listSessions(req.user._id));
  } catch (error) {
    next(error);
  }
};

exports.getSession = async (req, res, next) => {
  try {
    res.status(200).json(await researchService.getSession(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};

exports.createExperiment = async (req, res, next) => {
  try {
    const { suggestionId, targetColumn, featureColumn, severity } = req.body;
    res.status(201).json(await researchService.createExperiment(
      req.user._id,
      req.params.id,
      suggestionId,
      targetColumn,
      featureColumn,
      severity === undefined ? 0.1 : severity
    ));
  } catch (error) {
    next(error);
  }
};

exports.approveExperiment = async (req, res, next) => {
  try {
    res.status(202).json(await researchService.approveExperiment(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};
