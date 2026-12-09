const predictionService = require('../services/predictionService');

exports.single = async (req, res, next) => {
  try {
    const { projectId, modelId, data } = req.body;
    const result = await predictionService.predict(req.user._id, projectId, modelId, data);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.batch = async (req, res, next) => {
  try {
    const { projectId, modelId, datasetId } = req.body;
    const result = await predictionService.predictBatch(req.user._id, projectId, modelId, datasetId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.getHistory = async (req, res, next) => {
  try {
    const history = await predictionService.getHistory(req.user._id);
    res.status(200).json(history);
  } catch (err) { next(err); }
};
