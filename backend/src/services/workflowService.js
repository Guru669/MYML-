const workflowRepository = require('../repositories/workflowRepository');
const projectRepository = require('../repositories/projectRepository');

exports.saveWorkflow = async (userId, projectId, data) => {
  const project = await projectRepository.findByIdAndOwner(projectId, userId);
  if (!project) throw new Error('Project not found');

  if (data.id) {
    return workflowRepository.update(data.id, userId, data);
  } else {
    return workflowRepository.create({ ...data, projectId, ownerId: userId });
  }
};

exports.listWorkflows = async (userId, projectId) => {
  return workflowRepository.findByProject(projectId);
};

exports.getWorkflow = async (userId, workflowId) => {
  return workflowRepository.findByIdAndOwner(workflowId, userId);
};

exports.deleteWorkflow = async (userId, workflowId) => {
  return workflowRepository.delete(workflowId, userId);
};
