const reportService = require('../services/reportService');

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
