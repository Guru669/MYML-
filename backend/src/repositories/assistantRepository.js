const AssistantLog = require('../models/AssistantLog');
const mongoose = require('mongoose');

exports.create = (data) => AssistantLog.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return AssistantLog.find({ projectId }).sort({ createdAt: 1 });
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return AssistantLog.find({ ownerId }).sort({ createdAt: 1 });
};
