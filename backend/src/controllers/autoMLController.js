const autoMLService = require('../services/autoMLService');

exports.run = async (req, res, next) => {
  try {
    const { projectId, datasetId, config } = req.body;
    console.log(`Running AutoML for dataset ${datasetId} with config:`, config);
    const result = await autoMLService.runAutoML(req.user._id, projectId, datasetId, config);
    res.status(200).json(result);
  } catch (err) {
    console.error('AutoML Controller Error:', err.message);
    next(err);
  }
};
