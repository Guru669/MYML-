const Dataset = require('../models/Dataset');
const mongoose = require('mongoose');

exports.create = (data) => Dataset.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Dataset.find({ projectId }).sort({ createdAt: -1 });
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return Dataset.find({ ownerId }).sort({ createdAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Dataset.findOne({ _id: id, ownerId });
};

exports.delete = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Dataset.findByIdAndDelete(id);
};
