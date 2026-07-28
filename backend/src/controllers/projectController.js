const projectService = require('../services/projectService');

exports.create = async (req, res, next) => {
  try {
    const project = await projectService.createProject(req.user._id, req.body);
    res.status(201).json(project);
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const projects = await projectService.listProjects(req.user._id);
    res.status(200).json(projects);
  } catch (err) { next(err); }
};

exports.get = async (req, res, next) => {
  try {
    const project = await projectService.getProject(req.user._id, req.params.id);
    res.status(200).json(project);
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const project = await projectService.updateProject(req.user._id, req.params.id, req.body);
    res.status(200).json(project);
  } catch (err) { next(err); }
};

exports.delete = async (req, res, next) => {
  try {
    await projectService.deleteProject(req.user._id, req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
};
