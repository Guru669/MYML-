const reportService = require('../services/reportService');
const path = require('path');

exports.generate = async (req, res, next) => {
  try {
    const { projectId, ...data } = req.body;
    const report = await reportService.generateReport(req.user._id, projectId, data);
    res.status(201).json(report);
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const reports = await reportService.listReports(req.user._id, req.params.projectId);
    res.status(200).json(reports);
  } catch (err) { next(err); }
};

exports.download = async (req, res, next) => {
  try {
    const { report, absolutePath } = await reportService.getReportFile(req.params.id, req.user._id);
    const ext = path.extname(absolutePath) || '.pdf';
    const filename = `${report.name.replace(/[^a-zA-Z0-9_-]/g, '_')}${ext}`;
    res.download(absolutePath, filename);
  } catch (err) { next(err); }
};

exports.delete = async (req, res, next) => {
  try {
    await reportService.deleteReport(req.params.id, req.user._id);
    res.status(200).json({ message: 'Report deleted successfully' });
  } catch (err) { next(err); }
};
