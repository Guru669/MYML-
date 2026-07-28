const Workflow = require('../models/Workflow');

exports.create = (data) => Workflow.create(data);
exports.findByProject = (projectId) => Workflow.find({ projectId }).sort({ updatedAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => Workflow.findOne({ _id: id, ownerId });
exports.update = (id, ownerId, data) => Workflow.findOneAndUpdate({ _id: id, ownerId }, data, { new: true });
exports.delete = (id, ownerId) => Workflow.findOneAndDelete({ _id: id, ownerId });
