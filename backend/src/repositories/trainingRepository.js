const TrainingRun = require('../models/TrainingRun');

exports.create = (data) => TrainingRun.create(data);
exports.findById = (id) => TrainingRun.findById(id);
exports.findByOwner = (ownerId) => TrainingRun.find({ ownerId }).sort({ createdAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => TrainingRun.findOne({ _id: id, ownerId });
exports.update = (id, data) => TrainingRun.findByIdAndUpdate(id, data, { new: true });
exports.findByProject = (projectId) => TrainingRun.find({ projectId }).sort({ createdAt: -1 });
