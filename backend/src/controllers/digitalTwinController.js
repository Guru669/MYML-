const digitalTwinService = require('../services/digitalTwinService');

exports.createScenario = async (req, res, next) => {
  try {
    const {
      name, modelId, datasetId, targetColumn, kind, featureColumn, severity, seed, repeats
    } = req.body;
    res.status(202).json(await digitalTwinService.createScenario(
      req.user._id,
      name,
      modelId,
      datasetId,
      targetColumn,
      kind,
      featureColumn,
      severity,
      seed,
      repeats
    ));
  } catch (error) {
    next(error);
  }
};

exports.listScenarios = async (req, res, next) => {
  try {
    res.status(200).json(await digitalTwinService.listScenarios(req.user._id));
  } catch (error) {
    next(error);
  }
};

exports.getScenario = async (req, res, next) => {
  try {
    res.status(200).json(await digitalTwinService.getScenario(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};
