const PreprocessingHistory = require('../models/PreprocessingHistory');

exports.create = (data) => PreprocessingHistory.create(data);
exports.findByProject = (projectId) => PreprocessingHistory.find({ projectId }).sort({ createdAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => PreprocessingHistory.findOne({ _id: id, ownerId });
exports.update = (id, data) => PreprocessingHistory.findByIdAndUpdate(id, data, { new: true });
