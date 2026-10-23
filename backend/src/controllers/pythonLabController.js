const pythonLabService = require('../services/pythonLabService');

exports.save = async (req, res, next) => {
  try {
    const { projectId, ...data } = req.body;
    const script = await pythonLabService.saveScript(req.user._id, projectId, data);
    res.status(200).json(script);
  } catch (err) { next(err); }
};

exports.run = async (req, res, next) => {
  try {
    const result = await pythonLabService.runScript(req.user._id, req.params.id);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.runDirect = async (req, res, next) => {
  try {
    const { code } = req.body;
    const result = await pythonLabService.runDirect(code);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const scripts = await pythonLabService.listScripts(req.user._id, req.params.projectId);
    res.status(200).json(scripts);
  } catch (err) { next(err); }
};
