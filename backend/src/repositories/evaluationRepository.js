const Evaluation = require('../models/Evaluation');

exports.create = (data) => Evaluation.create(data);
exports.findByModel = (modelId) => Evaluation.find({ modelId }).sort({ createdAt: -1 });
exports.findByProject = (projectId) => Evaluation.find({ projectId }).sort({ createdAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => Evaluation.findOne({ _id: id, ownerId });
