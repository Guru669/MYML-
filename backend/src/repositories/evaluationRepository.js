const Evaluation = require('../models/Evaluation');
const mongoose = require('mongoose');

exports.create = (data) => Evaluation.create(data);

exports.findByModel = (modelId) => {
  if (!mongoose.Types.ObjectId.isValid(modelId)) return [];
  return Evaluation.find({ modelId }).sort({ createdAt: -1 });
};

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Evaluation.find({ projectId }).sort({ createdAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Evaluation.findOne({ _id: id, ownerId });
};
