const Workflow = require('../models/Workflow');
const mongoose = require('mongoose');

exports.create = (data) => Workflow.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Workflow.find({ projectId }).sort({ updatedAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Workflow.findOne({ _id: id, ownerId });
};

exports.update = (id, ownerId, data) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Workflow.findOneAndUpdate({ _id: id, ownerId }, data, { new: true });
};

exports.delete = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Workflow.findOneAndDelete({ _id: id, ownerId });
};
