const Activity = require('../models/Activity');

exports.create = (data) => Activity.create(data);
exports.findByProject = (projectId) => Activity.find({ projectId }).sort({ createdAt: -1 });
exports.findByOwner = (ownerId) => Activity.find({ ownerId }).sort({ createdAt: -1 });
