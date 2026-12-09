const preprocessingService = require('../services/preprocessingService');

exports.apply = async (req, res, next) => {
  try {
    const { projectId, datasetId, config } = req.body;
    const result = await preprocessingService.applyPreprocessing(req.user._id, projectId, datasetId, config);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.preview = async (req, res, next) => {
  try {
    const { datasetId } = req.query;
    const result = await preprocessingService.previewPreprocessing(req.user._id, datasetId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.getHistory = async (req, res, next) => {
  try {
    const history = await preprocessingService.getHistory(req.user._id, req.params.projectId);
    res.status(200).json(history);
  } catch (err) { next(err); }
};
