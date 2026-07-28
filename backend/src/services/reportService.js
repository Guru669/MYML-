const reportRepository = require('../repositories/reportRepository');
const pythonClient = require('../clients/pythonClient');

exports.generateReport = async (userId, projectId, data) => {
  const result = await pythonClient.post('/api/v1/reports/generate', { projectId, data });

  return reportRepository.create({
    projectId,
    ownerId: userId,
    name: data.name || `Report_${Date.now()}`,
    filePath: result.filePath,
    type: data.type || 'PDF'
  });
};

exports.listReports = async (userId, projectId) => {
  return reportRepository.findByProject(projectId);
};
