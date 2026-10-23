const PythonScript = require('../models/PythonScript');
const mongoose = require('mongoose');

exports.create = (data) => PythonScript.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return PythonScript.find({ projectId }).sort({ updatedAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return PythonScript.findOne({ _id: id, ownerId });
};

exports.update = (id, ownerId, data) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return PythonScript.findOneAndUpdate({ _id: id, ownerId }, data, { new: true });
};

exports.delete = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return PythonScript.findOneAndDelete({ _id: id, ownerId });
};
