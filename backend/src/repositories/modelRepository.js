const Model = require('../models/Model');
const mongoose = require('mongoose');

exports.create = (data) => Model.create(data);

exports.findById = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Model.findById(id);
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Model.findOne({ _id: id, ownerId });
};

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Model.find({ projectId }).sort({ createdAt: -1 });
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return Model.find({ ownerId }).sort({ createdAt: -1 });
};

exports.findByOwnerAndProject = (ownerId, projectId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId) || !mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Model.find({ ownerId, projectId }).sort({ createdAt: -1 });
};

exports.delete = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Model.findByIdAndDelete(id);
};

exports.update = (id, data) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Model.findByIdAndUpdate(id, data, { new: true });
};
