const projectRepository = require('../repositories/projectRepository');

exports.createProject = async (userId, data) => {
  return projectRepository.create({ ...data, ownerId: userId });
};

exports.listProjects = async (userId) => {
  return projectRepository.findByOwner(userId);
};

exports.getProject = async (userId, projectId) => {
  const project = await projectRepository.findByIdAndOwner(projectId, userId);
  if (!project) {
    const error = new Error('Project not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return project;
};

exports.updateProject = async (userId, projectId, data) => {
  const project = await projectRepository.update(projectId, userId, data);
  if (!project) {
    const error = new Error('Project not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return project;
};

exports.deleteProject = async (userId, projectId) => {
  const project = await projectRepository.delete(projectId, userId);
  if (!project) {
    const error = new Error('Project not found or access denied');
    error.statusCode = 404;
    throw error;
  }
  return project;
};
