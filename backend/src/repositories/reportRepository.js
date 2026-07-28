const Report = require('../models/Report');

exports.create = (data) => Report.create(data);
exports.findByProject = (projectId) => Report.find({ projectId }).sort({ createdAt: -1 });
exports.findByOwner = (ownerId) => Report.find({ ownerId }).sort({ createdAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => Report.findOne({ _id: id, ownerId });
exports.delete = (id) => Report.findByIdAndDelete(id);
