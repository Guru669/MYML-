const mongoose = require('mongoose');

const researchExperimentSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  researchSessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResearchSession', required: true },
  modelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Model', required: true },
  datasetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dataset', required: true },
  suggestionId: { type: String, required: true },
  plan: { type: mongoose.Schema.Types.Mixed, required: true },
  status: {
    type: String,
    enum: ['pending_approval', 'queued', 'running', 'completed', 'failed'],
    default: 'pending_approval',
    required: true
  },
  approvedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'BackgroundJob' },
  stressTestId: { type: mongoose.Schema.Types.ObjectId, ref: 'StressTest' },
  error: { type: String },
  completedAt: { type: Date },
}, { timestamps: true });

researchExperimentSchema.index({ ownerId: 1, researchSessionId: 1, createdAt: -1 });

module.exports = mongoose.model('ResearchExperiment', researchExperimentSchema);
