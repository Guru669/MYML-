const Prediction = require('../models/Prediction');

exports.create = (data) => Prediction.create(data);
exports.findByModel = (modelId) => Prediction.find({ modelId }).sort({ createdAt: -1 });
exports.findByOwner = (ownerId) => Prediction.find({ ownerId }).sort({ createdAt: -1 });
exports.findByIdAndOwner = (id, ownerId) => Prediction.findOne({ _id: id, ownerId });
