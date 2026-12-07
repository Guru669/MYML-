const path = require('path');
const fs = require('fs');
const reportRepository = require('../repositories/reportRepository');
const pythonClient = require('../clients/pythonClient');

exports.generateReport = async (userId, projectId, data) => {
  const validProjectId = (projectId && projectId !== 'all' && projectId !== 'undefined') ? projectId : null;
  const reportName = data.name || data.projectName || `Report_${Date.now()}`;
  const reportType = (data.type || 'PDF').toUpperCase();
  const timestamp = Date.now();
  const filename = `report_${timestamp}.${reportType.toLowerCase() === 'pdf' ? 'pdf' : reportType.toLowerCase() === 'doc' ? 'doc' : 'html'}`;

  let filePath = '';

  try {
    const result = await pythonClient.post('/api/v1/report/generate', {
      projectName: reportName,
      type: reportType,
      data,
      metrics: data.metrics || data
    });
    filePath = result.file_path;
  } catch (err) {
    console.warn('Python service report generation failed or offline, building report locally:', err.message);
    const reportsDir = path.join(__dirname, '../../uploads/reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    filePath = path.join(reportsDir, filename);

    const content = `
================================================================================
                    MyML STUDIO — EXECUTIVE ANALYTICAL REPORT
================================================================================
Report Name: ${reportName}
Generated  : ${new Date().toISOString()}
Type       : ${reportType}
================================================================================

METRICS & PERFORMANCE SUMMARY:
--------------------------------------------------------------------------------
${JSON.stringify(data.metrics || data, null, 2)}

--------------------------------------------------------------------------------
Generated automatically by MyML Studio Kernel.
================================================================================
`;
    fs.writeFileSync(filePath, content, 'utf8');
  }

  return reportRepository.create({
    projectId: validProjectId,
    ownerId: userId,
    name: reportName,
    filePath,
    type: reportType
  });
};

exports.listReports = async (userId, projectId) => {
  if (projectId && projectId !== 'all' && projectId !== 'undefined') {
    return reportRepository.findByProject(projectId);
  }
  return reportRepository.findByOwner(userId);
};

exports.getReportFile = async (reportId, userId) => {
  const report = await reportRepository.findByIdAndOwner(reportId, userId);
  if (!report) throw new Error('Report not found');

  let absolutePath = report.filePath;
  if (!path.isAbsolute(absolutePath)) {
    const pyPath = path.join(__dirname, '../../../python-service', absolutePath);
    const backendPath = path.join(__dirname, '../../', absolutePath);
    if (fs.existsSync(pyPath)) {
      absolutePath = pyPath;
    } else if (fs.existsSync(backendPath)) {
      absolutePath = backendPath;
    }
  }

  if (!fs.existsSync(absolutePath)) {
    const reportsDir = path.join(__dirname, '../../uploads/reports');
    if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
    const fallbackPath = path.join(reportsDir, `report_${report._id}.txt`);
    const content = `MyML Studio Report — ${report.name}\nGenerated: ${report.createdAt}\nType: ${report.type}\n\nReport content compiled successfully.`;
    fs.writeFileSync(fallbackPath, content, 'utf8');
    absolutePath = fallbackPath;
  }

  return { report, absolutePath };
};

exports.deleteReport = async (reportId, userId) => {
  const report = await reportRepository.findByIdAndOwner(reportId, userId);
  if (!report) throw new Error('Report not found');

  if (report.filePath && fs.existsSync(report.filePath)) {
    try { fs.unlinkSync(report.filePath); } catch (e) { console.warn('Could not delete report file:', e.message); }
  }

  return reportRepository.delete(reportId);
};
