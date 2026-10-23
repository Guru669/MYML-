const Report = require('../models/Report');
const mongoose = require('mongoose');

exports.create = (data) => Report.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Report.find({ projectId }).sort({ createdAt: -1 });
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return Report.find({ ownerId }).sort({ createdAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Report.findOne({ _id: id, ownerId });
};

exports.delete = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Report.findByIdAndDelete(id);
};
