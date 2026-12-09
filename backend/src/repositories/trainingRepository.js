const TrainingRun = require('../models/TrainingRun');
const mongoose = require('mongoose');

exports.create = (data) => TrainingRun.create(data);

exports.findById = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return TrainingRun.findById(id);
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return TrainingRun.find({ ownerId }).sort({ createdAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return TrainingRun.findOne({ _id: id, ownerId });
};

exports.findByJobAndOwner = (jobId, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(jobId) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return TrainingRun.findOne({ jobId, ownerId });
};

exports.update = (id, data) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return TrainingRun.findByIdAndUpdate(id, data, { new: true });
};

exports.findByProject = (projectId, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId) || !mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return TrainingRun.find({ projectId, ownerId }).sort({ createdAt: -1 });
};
