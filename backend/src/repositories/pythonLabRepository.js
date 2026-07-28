const PythonScript = require('../models/PythonScript');

exports.create = (data) => PythonScript.create(data);
exports.findByProject = (projectId) => PythonScript.find({ projectId }).sort({ updatedAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => PythonScript.findOne({ _id: id, ownerId });
exports.update = (id, ownerId, data) => PythonScript.findOneAndUpdate({ _id: id, ownerId }, data, { new: true });
exports.delete = (id, ownerId) => PythonScript.findOneAndDelete({ _id: id, ownerId });
