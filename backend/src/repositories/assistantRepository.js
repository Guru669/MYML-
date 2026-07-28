const AssistantLog = require('../models/AssistantLog');

exports.create = (data) => AssistantLog.create(data);
exports.findByProject = (projectId) => AssistantLog.find({ projectId }).sort({ createdAt: 1 });
exports.findByOwner = (ownerId) => AssistantLog.find({ ownerId }).sort({ createdAt: 1 });
