const fairnessService = require('../services/fairnessService');

exports.evaluate = async (req, res, next) => {
  try {
    const {
      modelId, datasetId, targetColumn, groupColumn,
      minGroupSize, positiveLabel, threshold
    } = req.body;
    res.status(201).json(await fairnessService.evaluate(
      req.user._id,
      modelId,
      datasetId,
      targetColumn,
      groupColumn,
      minGroupSize === undefined ? 5 : minGroupSize,
      positiveLabel,
      threshold
    ));
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    res.status(200).json(await fairnessService.list(req.user._id, req.query.projectId));
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    res.status(200).json(await fairnessService.get(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};
