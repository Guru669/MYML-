const stressTestingService = require('../services/stressTestingService');

exports.run = async (req, res, next) => {
  try {
    const { modelId, datasetId, targetColumn, scenarios, seed, repeats } = req.body;
    res.status(201).json(await stressTestingService.run(
      req.user._id,
      modelId,
      datasetId,
      targetColumn,
      scenarios,
      seed === undefined ? 42 : seed,
      repeats === undefined ? 1 : repeats
    ));
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    res.status(200).json(await stressTestingService.list(req.user._id, req.query.projectId));
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    res.status(200).json(await stressTestingService.get(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};
