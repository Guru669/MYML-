const visualizationService = require('../services/visualizationService');

exports.getVisualizationData = async (req, res, next) => {
  try {
    const { datasetId } = req.params;
    const { type, config } = req.query;
    const result = await visualizationService.getVisualizationData(req.user._id, datasetId, type, config);
    res.status(200).json(result);
  } catch (err) { next(err); }
};
