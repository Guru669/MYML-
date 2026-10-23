const PreprocessingHistory = require('../models/PreprocessingHistory');
const mongoose = require('mongoose');

exports.create = (data) => PreprocessingHistory.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return PreprocessingHistory.find({ projectId }).sort({ createdAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return PreprocessingHistory.findOne({ _id: id, ownerId });
};

exports.update = (id, data) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return PreprocessingHistory.findByIdAndUpdate(id, data, { new: true });
};
