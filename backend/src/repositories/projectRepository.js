const Project = require('../models/Project');

exports.create = (data) => Project.create(data);
exports.findByOwner = (ownerId) => Project.find({ ownerId }).sort({ updatedAt: -1 });
exports.findOneByOwner = (ownerId) => Project.findOne({ ownerId });
exports.findByIdAndOwner = (id, ownerId) => Project.findOne({ _id: id, ownerId });
exports.update = (id, ownerId, data) => Project.findOneAndUpdate({ _id: id, ownerId }, data, { new: true });
exports.delete = (id, ownerId) => Project.findOneAndDelete({ _id: id, ownerId });
