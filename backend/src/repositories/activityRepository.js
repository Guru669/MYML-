const Activity = require('../models/Activity');
const mongoose = require('mongoose');

exports.create = (data) => Activity.create(data);

exports.findByProject = (projectId) => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return [];
  return Activity.find({ projectId }).sort({ createdAt: -1 });
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return Activity.find({ ownerId }).sort({ createdAt: -1 });
};
