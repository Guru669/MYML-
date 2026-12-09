const backgroundJobService = require('../services/backgroundJobService');
const trainingService = require('../services/trainingService');
const { getIO } = require('../config/socket');

exports.list = async (req, res, next) => {
  try {
    const jobs = await backgroundJobService.listJobs(req.user._id, req.query.projectId);
    res.status(200).json(jobs);
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    const job = await backgroundJobService.getJob(req.user._id, req.params.id);
    res.status(200).json(job);
  } catch (error) {
    next(error);
  }
};

exports.cancel = async (req, res, next) => {
  try {
    const job = await backgroundJobService.cancelJob(req.user._id, req.params.id);
    if (job.type === 'training') {
      await trainingService.markTrainingCancelled(req.user._id, job._id);
    }
    const io = getIO();
    if (io) io.to(req.user._id.toString()).emit('job:updated', job);
    res.status(200).json(job);
  } catch (error) {
    next(error);
  }
};
