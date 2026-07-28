const workflowService = require('../services/workflowService');

exports.save = async (req, res, next) => {
  try {
    const { projectId, ...data } = req.body;
    const workflow = await workflowService.saveWorkflow(req.user._id, projectId, data);
    res.status(200).json(workflow);
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const workflows = await workflowService.listWorkflows(req.user._id, req.params.projectId);
    res.status(200).json(workflows);
  } catch (err) { next(err); }
};

exports.get = async (req, res, next) => {
  try {
    const workflow = await workflowService.getWorkflow(req.user._id, req.params.id);
    res.status(200).json(workflow);
  } catch (err) { next(err); }
};

exports.delete = async (req, res, next) => {
  try {
    await workflowService.deleteWorkflow(req.user._id, req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
};
