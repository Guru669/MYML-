const autoMLService = require('../services/autoMLService');

exports.run = async (req, res, next) => {
  try {
    const { projectId, datasetId, config } = req.body;
    const result = await autoMLService.runAutoML(req.user._id, projectId, datasetId, config);
    res.status(200).json(result);
  } catch (err) { next(err); }
};
