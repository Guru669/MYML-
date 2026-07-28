const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  inputData: { type: Object },
  outputData: { type: Object },
  type: { type: String, enum: ['single', 'batch'], default: 'single' },
}, { timestamps: true });

module.exports = mongoose.model('Prediction', predictionSchema);
