const Project = require('../models/Project');
const mongoose = require('mongoose');

exports.create = (data) => Project.create(data);

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return Project.find({ ownerId }).sort({ updatedAt: -1 });
};

exports.findOneByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Project.findOne({ ownerId });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Project.findOne({ _id: id, ownerId });
};

exports.update = (id, ownerId, data) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Project.findOneAndUpdate({ _id: id, ownerId }, data, { new: true });
};

exports.delete = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Project.findOneAndDelete({ _id: id, ownerId });
};
