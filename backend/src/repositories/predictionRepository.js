const Prediction = require('../models/Prediction');
const mongoose = require('mongoose');

exports.create = (data) => Prediction.create(data);

exports.findByModel = (modelId) => {
  if (!mongoose.Types.ObjectId.isValid(modelId)) return [];
  return Prediction.find({ modelId }).sort({ createdAt: -1 });
};

exports.findByOwner = (ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) return [];
  return Prediction.find({ ownerId }).sort({ createdAt: -1 });
};

exports.findByIdAndOwner = (id, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(ownerId)) return null;
  return Prediction.findOne({ _id: id, ownerId });
};
