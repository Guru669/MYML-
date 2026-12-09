const mongoose = require('mongoose');

const trainingRunSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  config: { type: Object, required: true },
  status: { type: String, enum: ['pending', 'training', 'completed', 'failed', 'cancelled'], default: 'pending' },
  progress: { type: Number, default: 0 },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'BackgroundJob' },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model' },
  metrics: { type: Object },
  error: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('TrainingRun', trainingRunSchema);
