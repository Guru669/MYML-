const reportRepository = require('../repositories/reportRepository');
const pythonClient = require('../clients/pythonClient');

exports.generateReport = async (userId, projectId, data) => {
  const result = await pythonClient.post('/api/v1/report/generate', {
    projectName: data.projectName || data.name || 'Project',
    type: data.type || 'PDF',
    data,
    metrics: data.metrics || data
  });

  return reportRepository.create({
    projectId,
    ownerId: userId,
    name: data.name || `Report_${Date.now()}`,
    filePath: result.file_path,
    type: data.type || 'PDF'
  });
};

exports.listReports = async (userId, projectId) => {
  if (projectId && projectId !== 'all') {
    return reportRepository.findByProject(projectId);
  }
  return reportRepository.findByOwner(userId);
};
