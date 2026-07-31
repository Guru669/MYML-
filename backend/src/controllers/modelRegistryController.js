const modelRegistryService = require('../services/modelRegistryService');

exports.list = async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const models = await modelRegistryService.listModels(req.user._id, projectId);
    res.status(200).json(models);
  } catch (err) { next(err); }
};

exports.get = async (req, res, next) => {
  try {
    const model = await modelRegistryService.getModel(req.user._id, req.params.id);
    res.status(200).json(model);
  } catch (err) { next(err); }
};

exports.delete = async (req, res, next) => {
  try {
    await modelRegistryService.deleteModel(req.user._id, req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
};

exports.deploy = async (req, res, next) => {
  try {
    const model = await modelRegistryService.deployModel(req.user._id, req.params.id);
    res.status(200).json(model);
  } catch (err) { next(err); }
};

exports.getMonitoring = async (req, res, next) => {
  try {
    const stats = await modelRegistryService.getMonitoring(req.user._id, req.params.id);
    res.status(200).json(stats);
  } catch (err) { next(err); }
};
