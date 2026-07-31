const trainingService = require('../services/trainingService');

exports.getAlgorithms = async (req, res, next) => {
  try {
    const algorithms = await trainingService.getAlgorithms();
    res.status(200).json(algorithms);
  } catch (err) { next(err); }
};

exports.analyze = async (req, res, next) => {
  try {
    const { datasetId, targetColumn } = req.body;
    const result = await trainingService.analyzeDataset(req.user._id, datasetId, targetColumn);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.compare = async (req, res, next) => {
  try {
    const { file_path, algorithms, targetColumn, testSize } = req.body;
    const result = await trainingService.compareAlgorithms(req.user._id, file_path, algorithms, targetColumn, testSize);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.start = async (req, res, next) => {
  try {
    const { projectId, datasetId, config } = req.body;
    const result = await trainingService.startTraining(req.user._id, projectId, datasetId, config);
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
};

exports.get = async (req, res, next) => {
  try {
    const run = await trainingService.getTrainingRun(req.user._id, req.params.id);
    res.status(200).json(run);
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const runs = await trainingService.listTrainingRuns(req.user._id, req.params.projectId);
    res.status(200).json(runs);
  } catch (err) { next(err); }
};
