const mongoose = require('mongoose');

const modelSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  algorithm: { type: String },
  type: { type: String },
  filePath: { type: String, required: true },
  metrics: { type: Object },
  trainingRunId: { type: mongoose.Schema.Types.ObjectId, ref: 'TrainingRun' },
  version: { type: Number, default: 1 },
  status: { type: String, enum: ['trained', 'deployed', 'archived'], default: 'trained' },
  deploymentUrl: { type: String },
  monitoring: {
    avgLatency: { type: Number, default: 0 },
    totalPredictions: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },
    lastDriftScore: { type: Number, default: 0 }
  }
}, { timestamps: true });

module.exports = mongoose.model('Model', modelSchema);
