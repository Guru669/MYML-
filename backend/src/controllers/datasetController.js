const datasetService = require('../services/datasetService');

exports.uploadDataset = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });
    const dataset = await datasetService.uploadAndValidate(req.user._id, req.body.projectId, req.file);
    res.status(201).json(dataset);
  } catch (err) { next(err); }
};

exports.getByProject = async (req, res, next) => {
  try {
    const datasets = await datasetService.getByProject(req.user._id, req.params.projectId);
    res.status(200).json(datasets);
  } catch (err) { next(err); }
};

exports.getByUser = async (req, res, next) => {
  try {
    const datasets = await datasetService.getByUser(req.user._id);
    res.status(200).json(datasets);
  } catch (err) { next(err); }
};

exports.previewDataset = async (req, res, next) => {
  try {
    const result = await datasetService.previewDataset(req.user._id, req.query.datasetId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.deleteDataset = async (req, res, next) => {
  try {
    await datasetService.deleteDataset(req.user._id, req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
};
