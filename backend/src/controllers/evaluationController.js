const evaluationService = require('../services/evaluationService');

exports.evaluate = async (req, res, next) => {
  try {
    const { projectId, modelId, datasetId } = req.body;
    const evaluation = await evaluationService.evaluateModel(req.user._id, projectId, modelId, datasetId);
    res.status(201).json(evaluation);
  } catch (err) { next(err); }
};

exports.getByModel = async (req, res, next) => {
  try {
    const evaluations = await evaluationService.getByModel(req.user._id, req.params.modelId);
    res.status(200).json(evaluations);
  } catch (err) { next(err); }
};
